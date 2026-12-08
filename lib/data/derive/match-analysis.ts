import { refId, type EspnCorePlay } from "../schemas/espn-core";
import type { AttackZones, MatchAnalysis, MomentumPoint, TeamStatMap } from "../types";

/**
 * Derived match views from ESPN's core play-by-play (Opta events, ~1,400 per match, each with a team, half, clock
 * and pitch position). Coordinates are from the acting side's view: x 0-100 towards the opponent's goal, y 0-100
 * with y = 0 on that side's right touchline.
 */

type Side = "home" | "away";
type Pair = { home: TeamStatMap; away: TeamStatMap };

const typeOf = (p: EspnCorePlay) => p.type?.text ?? "";
const isGoalType = (t: string) => (t.startsWith("Goal") && t !== "Goal Kick") || t === "Penalty - Scored";
const SHOT_TYPES = new Set(["Shot On Target", "Shot Off Target", "Shot Blocked", "Penalty - Saved", "Penalty - Missed"]);
const isShot = (p: EspnCorePlay) => !p.ownGoal && (SHOT_TYPES.has(typeOf(p)) || isGoalType(typeOf(p)));
const onTarget = (p: EspnCorePlay) => !p.ownGoal && (typeOf(p) === "Shot On Target" || typeOf(p) === "Penalty - Saved" || isGoalType(typeOf(p)));
const inBox = (p: EspnCorePlay) => (p.fieldPositionX ?? 0) >= 83 && (p.fieldPositionY ?? 0) >= 21.1 && (p.fieldPositionY ?? 0) <= 78.9;

/**
 * Stats counted per side from that side's own plays. Each is checked against ESPN's official full-match figure
 * before it is shown by half. `tolerance` allows for stats ESPN rounds or sums differently (xG per shot v team xG).
 */
const OWN: { key: string; count: (p: EspnCorePlay) => number; tolerance?: number }[] = [
  { key: "totalShots", count: (p) => Number(isShot(p)) },
  { key: "shotsOnTarget", count: (p) => Number(onTarget(p)) },
  // ESPN's "off target" includes blocked attempts (Chelsea v Liverpool: 7 wide + 6 blocked = 13).
  { key: "shotsOffTarget", count: (p) => Number(isShot(p) && !onTarget(p)) },
  { key: "blockedShots", count: (p) => Number(typeOf(p) === "Shot Blocked") },
  { key: "attemptsIbox", count: (p) => Number(isShot(p) && inBox(p)) },
  { key: "attemptsObox", count: (p) => Number(isShot(p) && !inBox(p)) },
  { key: "wonCorners", count: (p) => Number(typeOf(p) === "Corner Awarded") },
  { key: "foulsCommitted", count: (p) => Number(typeOf(p) === "Foul") },
  { key: "offsides", count: (p) => Number(typeOf(p) === "Offside") },
  { key: "yellowCards", count: (p) => Number(typeOf(p) === "Yellow Card") },
  { key: "redCards", count: (p) => Number(typeOf(p) === "Red Card") },
  { key: "interceptions", count: (p) => Number(typeOf(p) === "Interception") },
  { key: "totalClearance", count: (p) => Number(typeOf(p) === "Clear") },
  { key: "totalThrows", count: (p) => Number(typeOf(p) === "Throw In") },
  { key: "totalCrosses", count: (p) => Number(typeOf(p) === "Cross") },
  { key: "totalContest", count: (p) => Number(typeOf(p) === "Take On") },
];

/** On-ball actions used for possession share, attacking zones and momentum. */
const ON_BALL = new Set(["Pass", "Cross", "Assist", "Assists Shot", "Blocked Pass", "Take On", "Ball touch", "Dispossessed", "Shield ball opp"]);

export function analyseMatch(plays: EspnCorePlay[], homeEspnId: string, awayEspnId: string, official: Pair | null): MatchAnalysis {
  const sideOf = (p: EspnCorePlay): Side | null => {
    const t = refId(p.team, "teams");
    return t === homeEspnId ? "home" : t === awayEspnId ? "away" : null;
  };
  const tagged = plays.flatMap((p) => {
    const side = sideOf(p);
    const period = p.period?.number;
    return side && (period === 1 || period === 2) ? [{ p, side, period: period as 1 | 2 }] : [];
  });

  return {
    ...periodSplits(tagged, official),
    zones: attackZones(tagged),
    ...momentum(tagged),
  };
}

type Tagged = { p: EspnCorePlay; side: Side; period: 1 | 2 };

function periodSplits(tagged: Tagged[], official: Pair | null): Pick<MatchAnalysis, "periods" | "periodKeys"> {
  if (!official || !tagged.length) return { periods: null, periodKeys: [] };
  const sum = (side: Side, period: 0 | 1 | 2, f: (p: EspnCorePlay) => number) =>
    tagged.reduce((a, t) => a + (t.side === side && (period === 0 || t.period === period) ? f(t.p) : 0), 0);
  const opp = (s: Side): Side => (s === "home" ? "away" : "home");

  // Stats one side earns from the other's plays: keeper saves are the opponent's on-target attempts that were not
  // goals; outfield blocks are the opponent's blocked attempts.
  const derived: { key: string; of: (side: Side, period: 0 | 1 | 2) => number }[] = [
    { key: "saves", of: (s, per) => sum(opp(s), per, (p) => Number(onTarget(p) && !isGoalType(typeOf(p)))) },
    { key: "blocksMade", of: (s, per) => sum(opp(s), per, (p) => Number(typeOf(p) === "Shot Blocked")) },
  ];

  const periods = { 1: { home: {}, away: {} }, 2: { home: {}, away: {} } } as NonNullable<MatchAnalysis["periods"]>;
  const keys: string[] = [];
  const accept = (key: string, tolerance: number, value: (side: Side, period: 0 | 1 | 2) => number) => {
    const ok = (["home", "away"] as const).every((s) => {
      const want = official[s][key];
      return want !== undefined && Math.abs(value(s, 0) - want) <= tolerance + 1e-9;
    });
    if (!ok) return;
    keys.push(key);
    for (const per of [1, 2] as const) for (const s of ["home", "away"] as const) periods[per][s][key] = value(s, per);
  };
  for (const st of OWN) accept(st.key, st.tolerance ?? 0, (s, per) => sum(s, per, st.count));

  // xG: per-shot values can sum a little away from ESPN's team figure (Chelsea v Liverpool: 2.91 v 2.76), so the
  // official total is shared between the halves in proportion to the per-shot sums. Every shot must carry xG.
  const shotXg = (s: Side, per: 0 | 1 | 2) => sum(s, per, (p) => (isShot(p) ? (p.expectedGoals ?? NaN) : 0));
  if ((["home", "away"] as const).every((s) => official[s].expectedGoals !== undefined && Number.isFinite(shotXg(s, 0)) && Math.abs(shotXg(s, 0) - official[s].expectedGoals) <= 0.25)) {
    keys.push("expectedGoals");
    for (const per of [1, 2] as const)
      for (const s of ["home", "away"] as const) {
        const all = shotXg(s, 0);
        periods[per][s].expectedGoals = all > 0 ? (official[s].expectedGoals * shotXg(s, per)) / all : 0;
      }
  }
  for (const d of derived) accept(d.key, 0, d.of);

  // Possession by half is estimated from the share of on-ball actions; checked against ESPN's full-match figure.
  const touches = (s: Side, per: 0 | 1 | 2) => sum(s, per, (p) => Number(ON_BALL.has(typeOf(p))));
  const share = (s: Side, per: 0 | 1 | 2) => {
    const total = touches("home", per) + touches("away", per);
    return total ? (touches(s, per) / total) * 100 : 50;
  };
  accept("possessionPct", 4, share);

  return keys.length ? { periods, periodKeys: keys } : { periods: null, periodKeys: [] };
}

/**
 * Where each side's on-ball actions in the opponent's half happened, in thirds of the pitch width. Matches FotMob's
 * "Attacking zones" within a few points (Chelsea v Liverpool: 24/32/44 v 24/36/40).
 */
function attackZones(tagged: Tagged[]): MatchAnalysis["zones"] {
  const zone = (side: Side): AttackZones | null => {
    const ys = tagged.filter((t) => t.side === side && ON_BALL.has(typeOf(t.p)) && (t.p.fieldPositionX ?? 0) >= 50 && t.p.fieldPositionY !== undefined).map((t) => t.p.fieldPositionY!);
    if (ys.length < 10) return null;
    // y = 0 is the attacking side's right touchline.
    const right = ys.filter((y) => y < 100 / 3).length;
    const left = ys.filter((y) => y > 200 / 3).length;
    const pct = (n: number) => Math.round((n / ys.length) * 100);
    const l = pct(left);
    const r = pct(right);
    return { left: l, right: r, centre: 100 - l - r };
  };
  const home = zone("home");
  const away = zone("away");
  return home && away ? { home, away } : null;
}

/**
 * A momentum curve in the spirit of FotMob's: each on-ball action and shot in the opponent's half counts towards its
 * side, weighted by how close to goal it was (squared, so box entries dominate) and by xG for shots. Per-minute
 * balances are smoothed with a Gaussian kernel and scaled so the strongest spell reaches ±1. It is our estimate,
 * not Opta's threat model, and the page says so.
 */
function momentum(tagged: Tagged[]): Pick<MatchAnalysis, "momentum" | "firstHalfLength"> {
  const minuteOf = (t: Tagged) => (t.p.clock?.value ?? 0) / 60;
  const firstEnd = Math.max(45, ...tagged.filter((t) => t.period === 1).map(minuteOf));
  const secondEnd = Math.max(90, ...tagged.filter((t) => t.period === 2).map(minuteOf));
  const firstHalfLength = Math.ceil(firstEnd);
  const bins1 = Math.ceil(firstEnd);
  const bins2 = Math.ceil(secondEnd - 45);
  const raw = new Array<number>(bins1 + bins2).fill(0);

  for (const t of tagged) {
    const x = t.p.fieldPositionX;
    if (x === undefined) continue;
    const shot = isShot(t.p);
    if (!shot && !ON_BALL.has(typeOf(t.p))) continue;
    const depth = Math.max(0, (x - 50) / 50);
    let w = depth * depth;
    if (shot) w += 1 + 6 * (t.p.expectedGoals ?? 0.08);
    if (!w) continue;
    const m = minuteOf(t);
    const bin = t.period === 1 ? Math.min(bins1 - 1, Math.floor(m)) : bins1 + Math.min(bins2 - 1, Math.max(0, Math.floor(m - 45)));
    raw[bin] += t.side === "home" ? w : -w;
  }

  // Smooth within each half only, so the half-time break doesn't blur the two halves together.
  const smooth = (arr: number[]) =>
    arr.map((_, i) => {
      let num = 0;
      let den = 0;
      for (let j = Math.max(0, i - 4); j <= Math.min(arr.length - 1, i + 4); j++) {
        const k = Math.exp(-((i - j) ** 2) / (2 * 1.3 ** 2));
        num += arr[j] * k;
        den += k;
      }
      return num / den;
    });
  const s = [...smooth(raw.slice(0, bins1)), ...smooth(raw.slice(bins1))];
  const peak = Math.max(1e-6, ...s.map(Math.abs));
  const points: MomentumPoint[] = s.map((v, i) => ({
    minute: i < bins1 ? i + 0.5 : firstHalfLength + (i - bins1) + 0.5,
    period: i < bins1 ? 1 : 2,
    value: Math.round((v / peak) * 1000) / 1000,
  }));
  return { momentum: tagged.length ? points : [], firstHalfLength };
}
