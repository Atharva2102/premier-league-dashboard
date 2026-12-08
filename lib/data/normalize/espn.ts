import type { EspnCommentaryItem, EspnDetail, EspnEvent, EspnSummary } from "../schemas/espn";
import { refId, type EspnCorePlay, type EspnCoreTeamStats } from "../schemas/espn-core";
import type {
  LineupPlayer,
  LiveMatch,
  MatchEvent,
  MatchEventType,
  MatchShots,
  MatchSummary,
  OwnGoal,
  Shot,
  ShotBodyPart,
  ShotOutcome,
  ShotSituation,
  TeamMatchStats,
  TeamStatMap,
} from "../types";
import { estimateXg } from "../derive/xg";
import { analyseMatch } from "../derive/match-analysis";
import { fplIdFromEspn } from "../teams";

function toNumber(v: string | number | undefined | null): number | null {
  if (v === undefined || v === null || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function classifyEvent(d: EspnDetail): MatchEventType {
  const text = (d.type?.text ?? "").toLowerCase();
  if (d.ownGoal) return "own-goal";
  if (d.scoringPlay) return d.penaltyKick ? "penalty" : "goal";
  if (d.penaltyKick && !d.scoringPlay && text.includes("penalty")) return "penalty-missed";
  if (d.redCard) return text.includes("second") || text.includes("yellow") ? "second-yellow" : "red";
  if (d.yellowCard) return "yellow";
  if (text.includes("var")) return "var";
  if (text.includes("goal")) return "goal";
  return "other";
}

export function normalizeEvents(details: EspnDetail[] | undefined): MatchEvent[] {
  if (!details) return [];
  return details
    .map((d) => {
      const type = classifyEvent(d);
      const athletes = d.athletesInvolved ?? [];
      const primary = athletes[0];
      const second = athletes[1];
      return {
        minute: d.clock?.displayValue ?? "",
        minuteValue: d.clock?.value ?? 0,
        type,
        teamId: d.team ? fplIdFromEspn(d.team.id) : null,
        espnTeamId: d.team?.id ?? null,
        player: primary ? { name: primary.displayName ?? primary.shortName ?? "", espnId: primary.id ?? null } : null,
        assist: type === "goal" && second ? { name: second.displayName ?? second.shortName ?? "", espnId: second.id ?? null } : null,
        scoreValue: d.scoreValue ?? 0,
        text: d.type?.text ?? "",
      } satisfies MatchEvent;
    })
    .filter((e) => e.type !== "other")
    .sort((a, b) => a.minuteValue - b.minuteValue);
}

export function normalizeLiveMatch(ev: EspnEvent): LiveMatch | null {
  const comp = ev.competitions[0];
  if (!comp) return null;
  const home = comp.competitors.find((c) => c.homeAway === "home");
  const away = comp.competitors.find((c) => c.homeAway === "away");
  if (!home || !away) return null;
  const status = comp.status ?? ev.status;
  const side = (c: typeof home) => ({
    teamId: fplIdFromEspn(c.team.id),
    espnId: c.team.id,
    name: c.team.displayName ?? c.team.name ?? "",
    abbr: c.team.abbreviation ?? "",
    score: toNumber(c.score),
    form: c.form ?? null,
    winner: c.winner ?? null,
  });
  return {
    espnId: ev.id,
    date: comp.date ?? ev.date,
    state: status.type.state,
    statusDetail: status.type.detail ?? status.type.description ?? "",
    statusShort: status.type.shortDetail ?? "",
    clock: status.displayClock ?? "",
    completed: Boolean(status.type.completed),
    home: side(home),
    away: side(away),
    venue: comp.venue?.fullName ? { name: comp.venue.fullName, city: comp.venue.address?.city ?? null } : null,
    attendance: comp.attendance ?? null,
    events: normalizeEvents(comp.details),
  };
}

function statsFrom(espnId: string, stats: { name: string; displayValue?: string; value?: number }[] | undefined): TeamMatchStats {
  const get = (name: string) => {
    const s = stats?.find((x) => x.name === name);
    if (!s) return null;
    return s.value ?? toNumber(s.displayValue);
  };
  return {
    teamId: fplIdFromEspn(espnId),
    espnId,
    possession: get("possessionPct"),
    shots: get("totalShots"),
    shotsOnTarget: get("shotsOnTarget"),
    fouls: get("foulsCommitted"),
    corners: get("wonCorners"),
    offsides: get("offsides"),
    saves: get("saves"),
    yellowCards: get("yellowCards"),
    redCards: get("redCards"),
    penaltyGoals: get("penaltyKickGoals"),
    penaltyShots: get("penaltyKickShots"),
  };
}

export function normalizeSummary(s: EspnSummary, core?: CoreExtras): MatchSummary | null {
  const comp = s.header.competitions[0];
  if (!comp) return null;
  const home = comp.competitors.find((c) => c.homeAway === "home");
  const away = comp.competitors.find((c) => c.homeAway === "away");
  if (!home || !away) return null;
  const status = comp.status;
  const bsHome = s.boxscore?.teams?.find((t) => t.team.id === home.team.id);
  const bsAway = s.boxscore?.teams?.find((t) => t.team.id === away.team.id);
  const stats = bsHome && bsAway ? { home: statsFrom(home.team.id, bsHome.statistics), away: statsFrom(away.team.id, bsAway.statistics) } : null;

  const lineupFor = (homeAway: "home" | "away"): LineupPlayer[] => {
    const r = s.rosters?.find((x) => x.homeAway === homeAway);
    return (r?.roster ?? []).map((p) => {
      const stat = (name: string) => p.stats?.find((x) => x.name === name)?.value ?? 0;
      const plays = p.plays ?? [];
      const count = (f: (x: (typeof plays)[number]) => boolean | undefined) => plays.filter(f).length;
      return {
        name: p.athlete?.displayName ?? p.athlete?.shortName ?? "",
        espnId: p.athlete?.id ?? null,
        jersey: p.jersey ?? null,
        position: p.position?.abbreviation ?? p.position?.name ?? null,
        starter: Boolean(p.starter),
        subbedIn: Boolean(p.subbedIn),
        subbedOut: Boolean(p.subbedOut),
        formationPlace: p.formationPlace ?? (p.starter ? 99 : 0),
        // Roster stats first; the player's own plays as a fallback when ESPN leaves the stats out.
        goals: stat("totalGoals") || count((x) => x.didScore && !x.ownGoal),
        ownGoals: stat("ownGoals") || count((x) => x.ownGoal),
        assists: stat("goalAssists") || count((x) => x.didAssist),
        yellowCards: stat("yellowCards") || count((x) => x.yellowCard),
        redCards: stat("redCards") || count((x) => x.redCard),
        subMinute: plays.find((x) => x.substitution)?.clock?.displayValue ?? null,
      };
    });
  };
  const lineups = s.rosters && s.rosters.length ? { home: lineupFor("home"), away: lineupFor("away") } : null;
  const teamStats = withDerivedStats(core?.stats);
  const referee = s.gameInfo?.officials?.find((o) => (o.position?.name ?? "").toLowerCase().includes("referee") && !(o.position?.name ?? "").toLowerCase().includes("assistant"));

  return {
    espnId: s.header.id,
    date: comp.date,
    state: status?.type.state ?? "post",
    statusDetail: status?.type.detail ?? "",
    home: { teamId: fplIdFromEspn(home.team.id), espnId: home.team.id, name: home.team.displayName ?? "", score: toNumber(home.score) },
    away: { teamId: fplIdFromEspn(away.team.id), espnId: away.team.id, name: away.team.displayName ?? "", score: toNumber(away.score) },
    venue: s.gameInfo?.venue?.fullName ? { name: s.gameInfo.venue.fullName, city: s.gameInfo.venue.address?.city ?? null } : null,
    attendance: s.gameInfo?.attendance ?? null,
    referee: referee?.fullName ?? referee?.displayName ?? null,
    stats,
    events: normalizeEvents(comp.details),
    lineups,
    formations: {
      home: s.rosters?.find((x) => x.homeAway === "home")?.formation ?? null,
      away: s.rosters?.find((x) => x.homeAway === "away")?.formation ?? null,
    },
    headline: s.article?.headline ?? null,
    shots: matchShots(s, core, home, away),
    teamStats,
    analysis: core?.plays?.length ? analyseMatch(core.plays, home.team.id, away.team.id, teamStats) : null,
  };
}

/** ESPN's team stats plus "blocksMade" (outfield blocks = the opponent's blocked attempts), as FotMob shows. */
function withDerivedStats(stats: { home: TeamStatMap; away: TeamStatMap } | null | undefined): { home: TeamStatMap; away: TeamStatMap } | null {
  if (!stats) return null;
  const blocks = (opp: TeamStatMap): TeamStatMap => (opp.blockedShots !== undefined ? { blocksMade: opp.blockedShots } : {});
  return { home: { ...stats.home, ...blocks(stats.away) }, away: { ...stats.away, ...blocks(stats.home) } };
}

/**
 * Official Opta xG from the core feed when it has the match; otherwise commentary locations + our estimate.
 * Headline totals use ESPN's team xG when present: the per-shot values occasionally sum a few hundredths away
 * from it (e.g. 4.02 v 3.96), and the team figure is the one ESPN's own page shows.
 */
function matchShots(s: EspnSummary, core: CoreExtras | undefined, home: { team: { id: string; displayName?: string } }, away: { team: { id: string; displayName?: string } }): MatchShots | null {
  const shots =
    (core?.plays ? parseCoreShots(core.plays, home.team.id, away.team.id, rosterNames(s)) : null) ??
    parseShots(s.commentary, home.team.displayName ?? "", away.team.displayName ?? "");
  const h = core?.stats?.home.expectedGoals;
  const a = core?.stats?.away.expectedGoals;
  if (shots && shots.source === "opta" && h !== undefined && a !== undefined) return { ...shots, xg: { home: h, away: a } };
  return shots;
}

/** Extra data from ESPN's core API, fetched alongside the summary. Either part may be missing. */
export type CoreExtras = { plays: EspnCorePlay[] | null; stats: { home: TeamStatMap; away: TeamStatMap } | null };

/** ESPN athlete id → display name, from both line-ups. */
function rosterNames(s: EspnSummary): Map<string, string> {
  const names = new Map<string, string>();
  for (const r of s.rosters ?? []) for (const p of r.roster ?? []) if (p.athlete?.id && p.athlete.displayName) names.set(p.athlete.id, p.athlete.displayName);
  return names;
}

/** Flattens ESPN's categorised team statistics into one name → value map. */
export function normalizeTeamStats(raw: EspnCoreTeamStats): TeamStatMap {
  const out: TeamStatMap = {};
  for (const cat of raw.splits.categories)
    for (const st of cat.stats) {
      const v = st.value ?? (st.displayValue !== undefined ? Number(st.displayValue) : NaN);
      if (Number.isFinite(v) && !(st.name in out)) out[st.name] = v;
    }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Shots from ESPN play-by-play. Every attempt carries Opta-style coordinates (attacking towards x = 100) and a
// commentary line ("Attempt saved. X (Club) header from the centre of the box ... Assisted by Y with a cross
// following a corner."). Body part and situation come from that text; scripts/fit-xg.mjs classifies the same way.

const SHOT_OUTCOME: Record<string, ShotOutcome> = {
  Goal: "goal",
  "Goal - Header": "goal",
  "Goal - Free-kick": "goal",
  "Goal - Volley": "goal",
  "Penalty - Scored": "goal",
  "Shot On Target": "saved",
  "Penalty - Saved": "saved",
  "Shot Off Target": "off-target",
  "Penalty - Missed": "off-target",
  "Shot Blocked": "blocked",
  "Shot Hit Woodwork": "woodwork",
  "Penalty - Hit Woodwork": "woodwork",
};

function shotSituation(type: string, text: string): ShotSituation {
  if (type.startsWith("Penalty")) return "penalty";
  const s = text.toLowerCase();
  if (s.includes("direct free kick") || type === "Goal - Free-kick") return "free-kick";
  if (s.includes("following a corner")) return "corner";
  if (s.includes("set piece")) return "set-piece";
  if (s.includes("fast break")) return "fast-break";
  return "open-play";
}

function shotBodyPart(type: string, text: string): ShotBodyPart {
  const s = text.toLowerCase();
  if (s.includes("header") || type === "Goal - Header") return "head";
  if (s.includes("right footed")) return "right-foot";
  if (s.includes("left footed")) return "left-foot";
  return "other";
}

/** "45'+2'" in period 1 → 47; "90'+4'" → 94; "67'" → 67. ESPN's numeric clock stops at 45:00 / 90:00 in stoppage time. */
export function matchMinute(label: string, fallbackSeconds: number | undefined): number {
  const m = label.match(/^(\d+)'?(?:\s*\+\s*(\d+))?/);
  if (m) return Number(m[1]) + (m[2] ? Number(m[2]) : 0);
  return fallbackSeconds !== undefined ? Math.ceil(fallbackSeconds / 60) : 0;
}

const normName = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z]/g, "");

export function parseShots(commentary: EspnCommentaryItem[] | undefined, homeName: string, awayName: string): MatchShots | null {
  if (!commentary?.length) return null;
  const home = normName(homeName);
  const away = normName(awayName);
  const sideOf = (team: string | undefined): "home" | "away" | null => {
    const t = normName(team ?? "");
    return t === home ? "home" : t === away ? "away" : null;
  };
  const shots: Shot[] = [];
  const ownGoals: OwnGoal[] = [];
  const ordered = [...commentary].sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));
  for (const c of ordered) {
    const p = c.play;
    const type = p?.type?.text ?? "";
    const side = sideOf(p?.team?.displayName);
    if (!p || !side) continue;
    const minuteLabel = p.clock?.displayValue ?? "";
    const minute = matchMinute(minuteLabel, p.clock?.value);
    const period = p.period?.number ?? (minute > 45 ? 2 : 1);
    const player = p.participants?.[0]?.athlete?.displayName ?? "";
    if (type === "Own Goal") {
      ownGoals.push({ side, player, minuteLabel, period, minute });
      continue;
    }
    const outcome = SHOT_OUTCOME[type];
    if (!outcome || p.fieldPositionX === undefined || p.fieldPositionY === undefined) continue;
    const text = c.text ?? p.text ?? "";
    const situation = shotSituation(type, text);
    const bodyPart = shotBodyPart(type, text);
    const x = p.fieldPositionX;
    const y = p.fieldPositionY;
    shots.push({
      id: p.id ?? `${side}-${minuteLabel}-${shots.length}`,
      side,
      player,
      playerEspnId: null,
      assist: assistFromText(text),
      assistEspnId: null,
      minuteLabel,
      period,
      minute,
      x,
      y,
      goalY: p.goalPositionY ?? null,
      goalZ: null,
      outcome,
      situation,
      bodyPart,
      xg: estimateXg({ x, y, bodyPart, situation }),
      xgot: null,
      xgSource: "estimate",
      distanceYards: null,
      targetZone: null,
      text,
    });
  }
  return finishShots(shots, ownGoals);
}

function assistFromText(text: string): string | null {
  return text.match(/Assisted by ([^.]+?)(?: with | following |\.|$)/)?.[1]?.trim() ?? null;
}

function finishShots(shots: Shot[], ownGoals: OwnGoal[]): MatchShots | null {
  if (!shots.length && !ownGoals.length) return null;
  const total = (s: "home" | "away") => shots.filter((x) => x.side === s).reduce((a, x) => a + x.xg, 0);
  const opta = shots.filter((s) => s.xgSource === "opta").length;
  const source = opta === shots.length ? "opta" : opta === 0 ? "estimate" : "mixed";
  return { shots, ownGoals, xg: { home: total("home"), away: total("away") }, source };
}

// ---------------------------------------------------------------------------------------------------------------
// Shots from ESPN's core API: the same Opta event feed with structured fields and Opta's own xG / xGOT per shot.

const CORE_SITUATION: Record<string, ShotSituation> = {
  "Regular Play": "open-play",
  "Fast Break": "fast-break",
  "From Corner": "corner",
  "Set Piece": "set-piece",
  "Throw-in Set Piece": "throw-in",
  "Free Kick": "free-kick",
  Penalty: "penalty",
};
const CORE_BODY: Record<string, ShotBodyPart> = { "Right Foot": "right-foot", "Left Foot": "left-foot", Header: "head" };

/** "Attempt saved. Liam Delap (Nottingham Forest) left footed..." → "Liam Delap". */
function shooterFromText(text: string): string {
  return text.match(/(?:^|[.!]\s+)([^.!()]+?) \([^)]+\)/)?.[1]?.trim() ?? "";
}

export function parseCoreShots(plays: EspnCorePlay[], homeEspnId: string, awayEspnId: string, names: Map<string, string>): MatchShots | null {
  const shots: Shot[] = [];
  const ownGoals: OwnGoal[] = [];
  const ordered = plays
    .map((p) => ({ p, minute: matchMinute(p.clock?.displayValue ?? "", p.clock?.value), period: p.period?.number ?? 1 }))
    .sort((a, b) => a.period - b.period || a.minute - b.minute || Number(a.p.id) - Number(b.p.id));
  for (const { p, minute, period } of ordered) {
    const type = p.type?.text ?? "";
    const teamId = refId(p.team, "teams");
    const side = teamId === homeEspnId ? "home" : teamId === awayEspnId ? "away" : null;
    if (!side) continue;
    const minuteLabel = p.clock?.displayValue ?? "";
    const text = p.text ?? "";
    const athleteOf = (role: string) => refId(p.participants?.find((x) => x.type === role)?.athlete, "athletes");
    if (type === "Own Goal") {
      const id = athleteOf("scorer");
      ownGoals.push({ side, player: (id && names.get(id)) || text.match(/Own Goal by ([^,]+),/)?.[1] || "", minuteLabel, period, minute });
      continue;
    }
    const outcome = SHOT_OUTCOME[type] ?? (type.startsWith("Goal") && type !== "Goal Kick" ? "goal" : undefined);
    if (!outcome || p.fieldPositionX === undefined || p.fieldPositionY === undefined) continue;
    const situation = type.startsWith("Penalty") ? "penalty" : (CORE_SITUATION[p.shotInfo?.text ?? ""] ?? shotSituation(type, text));
    const bodyPart = CORE_BODY[p.contactType?.text ?? ""] ?? shotBodyPart(type, text);
    const shooterId = athleteOf(outcome === "goal" ? "scorer" : "shooter") ?? refId(p.participants?.[0]?.athlete, "athletes");
    const assistId = athleteOf("assister");
    const x = p.fieldPositionX;
    const y = p.fieldPositionY;
    const official = p.expectedGoals !== undefined;
    shots.push({
      id: p.id,
      side,
      player: (shooterId && names.get(shooterId)) || shooterFromText(text),
      playerEspnId: shooterId,
      assist: (assistId && names.get(assistId)) || assistFromText(text),
      assistEspnId: assistId,
      minuteLabel,
      period,
      minute,
      x,
      y,
      goalY: p.goalPositionY ?? null,
      goalZ: p.goalPositionZ ?? null,
      outcome,
      situation,
      bodyPart,
      xg: official ? p.expectedGoals! : estimateXg({ x, y, bodyPart, situation }),
      xgot: p.expectedGoalsOnTarget ?? null,
      xgSource: official ? "opta" : "estimate",
      distanceYards: p.statYardage ?? null,
      targetZone: p.targetZone?.text ?? null,
      text,
    });
  }
  return finishShots(shots, ownGoals);
}
