import type { Fixture, Player, Position, Team } from "../types";
import { playedFixtures, resultFor } from "./standings";

export type PlayerStatKey =
  | "goals"
  | "assists"
  | "goalInvolvements"
  | "xG"
  | "xA"
  | "xGI"
  | "xGDelta"
  | "cleanSheets"
  | "saves"
  | "yellowCards"
  | "redCards"
  | "tackles"
  | "cbi"
  | "recoveries"
  | "defensiveContribution"
  | "bonus"
  | "bps"
  | "ictIndex"
  | "minutes"
  | "totalPoints"
  | "selectedBy"
  | "price"
  | "xGC"
  | "goalsConceded"
  | "penaltiesSaved"
  | "ownGoals";

export type StatDef = {
  key: PlayerStatKey;
  label: string;
  short: string;
  glossary: string;
  decimals: number;
  higherIsBetter: boolean;
  positions?: Position[];
  minMinutes?: number;
  value: (p: Player) => number;
};

export const PLAYER_STATS: StatDef[] = [
  { key: "goals", label: "Goals", short: "G", glossary: "goals", decimals: 0, higherIsBetter: true, value: (p) => p.goals },
  { key: "assists", label: "Assists", short: "A", glossary: "assists", decimals: 0, higherIsBetter: true, value: (p) => p.assists },
  { key: "goalInvolvements", label: "Goal involvements", short: "G+A", glossary: "goalInvolvements", decimals: 0, higherIsBetter: true, value: (p) => p.goals + p.assists },
  { key: "xG", label: "Expected goals", short: "xG", glossary: "xG", decimals: 2, higherIsBetter: true, value: (p) => p.xG },
  { key: "xA", label: "Expected assists", short: "xA", glossary: "xA", decimals: 2, higherIsBetter: true, value: (p) => p.xA },
  { key: "xGI", label: "Expected goal involvements", short: "xGI", glossary: "xGI", decimals: 2, higherIsBetter: true, value: (p) => p.xGI },
  { key: "xGDelta", label: "Finishing (G − xG)", short: "G−xG", glossary: "xGDelta", decimals: 2, higherIsBetter: true, minMinutes: 180, value: (p) => p.goals - p.xG },
  { key: "cleanSheets", label: "Clean sheets", short: "CS", glossary: "cleanSheets", decimals: 0, higherIsBetter: true, positions: ["GKP", "DEF"], value: (p) => p.cleanSheets },
  { key: "saves", label: "Saves", short: "SV", glossary: "saves", decimals: 0, higherIsBetter: true, positions: ["GKP"], value: (p) => p.saves },
  { key: "penaltiesSaved", label: "Penalties saved", short: "PS", glossary: "penaltiesSaved", decimals: 0, higherIsBetter: true, positions: ["GKP"], value: (p) => p.penaltiesSaved },
  { key: "xGC", label: "Expected goals conceded", short: "xGC", glossary: "xGC", decimals: 2, higherIsBetter: false, positions: ["GKP", "DEF"], minMinutes: 450, value: (p) => p.xGC },
  { key: "goalsConceded", label: "Goals conceded", short: "GC", glossary: "goalsConceded", decimals: 0, higherIsBetter: false, positions: ["GKP"], minMinutes: 450, value: (p) => p.goalsConceded },
  { key: "yellowCards", label: "Yellow cards", short: "YC", glossary: "yellowCards", decimals: 0, higherIsBetter: true, value: (p) => p.yellowCards },
  { key: "redCards", label: "Red cards", short: "RC", glossary: "redCards", decimals: 0, higherIsBetter: true, value: (p) => p.redCards },
  { key: "ownGoals", label: "Own goals", short: "OG", glossary: "ownGoals", decimals: 0, higherIsBetter: true, value: (p) => p.ownGoals },
  { key: "tackles", label: "Tackles", short: "TKL", glossary: "tackles", decimals: 0, higherIsBetter: true, value: (p) => p.tackles },
  { key: "cbi", label: "Clearances, blocks & interceptions", short: "CBI", glossary: "cbi", decimals: 0, higherIsBetter: true, value: (p) => p.cbi },
  { key: "recoveries", label: "Recoveries", short: "REC", glossary: "recoveries", decimals: 0, higherIsBetter: true, value: (p) => p.recoveries },
  { key: "defensiveContribution", label: "Defensive contribution", short: "DEF", glossary: "defensiveContribution", decimals: 0, higherIsBetter: true, value: (p) => p.defensiveContribution },
  { key: "bonus", label: "Bonus points", short: "BON", glossary: "bonus", decimals: 0, higherIsBetter: true, value: (p) => p.bonus },
  { key: "bps", label: "Bonus Points System", short: "BPS", glossary: "bps", decimals: 0, higherIsBetter: true, value: (p) => p.bps },
  { key: "ictIndex", label: "ICT index", short: "ICT", glossary: "ictIndex", decimals: 1, higherIsBetter: true, value: (p) => p.ictIndex },
  { key: "minutes", label: "Minutes", short: "MIN", glossary: "minutes", decimals: 0, higherIsBetter: true, value: (p) => p.minutes },
  { key: "totalPoints", label: "FPL points", short: "PTS", glossary: "bonus", decimals: 0, higherIsBetter: true, value: (p) => p.totalPoints },
  { key: "selectedBy", label: "FPL ownership", short: "OWN%", glossary: "selectedBy", decimals: 1, higherIsBetter: true, value: (p) => p.selectedBy },
  { key: "price", label: "FPL price", short: "£m", glossary: "price", decimals: 1, higherIsBetter: true, value: (p) => p.price },
];

export const STAT_BY_KEY = new Map(PLAYER_STATS.map((s) => [s.key, s]));

export function statDef(key: string): StatDef {
  return STAT_BY_KEY.get(key as PlayerStatKey) ?? PLAYER_STATS[0];
}

export type LeaderRow = { rank: number; player: Player; value: number; tied: boolean };

export function leaders(
  players: Player[],
  key: PlayerStatKey,
  opts: { limit?: number; teamId?: number; position?: Position; minMinutes?: number } = {},
): LeaderRow[] {
  const def = statDef(key);
  const limit = opts.limit ?? 20;
  let pool = players.filter((p) => p.minutes > 0 || def.key === "price" || def.key === "selectedBy");
  if (opts.teamId) pool = pool.filter((p) => p.teamId === opts.teamId);
  if (opts.position) pool = pool.filter((p) => p.position === opts.position);
  else if (def.positions) pool = pool.filter((p) => def.positions!.includes(p.position));
  const minMinutes = opts.minMinutes ?? def.minMinutes ?? 0;
  if (minMinutes) pool = pool.filter((p) => p.minutes >= minMinutes);
  const sorted = pool
    .map((p) => ({ player: p, value: def.value(p) }))
    .filter((x) => Number.isFinite(x.value))
    .sort((a, b) => (def.higherIsBetter ? b.value - a.value : a.value - b.value) || b.player.minutes - a.player.minutes);
  const out: LeaderRow[] = [];
  let lastValue: number | null = null;
  let lastRank = 0;
  sorted.slice(0, limit).forEach((x, i) => {
    const tied = lastValue !== null && x.value === lastValue;
    const rank = tied ? lastRank : i + 1;
    out.push({ rank, player: x.player, value: x.value, tied });
    lastValue = x.value;
    lastRank = rank;
  });
  return out;
}

export type SetPieceDuties = {
  teamId: number;
  penalties: Player[];
  freeKicks: Player[];
  corners: Player[];
};

export function setPieceDuties(teams: Team[], players: Player[]): SetPieceDuties[] {
  const byOrder = (k: "penaltiesOrder" | "freeKicksOrder" | "cornersOrder") => (a: Player, b: Player) => (a[k] ?? 99) - (b[k] ?? 99);
  return teams.map((t) => {
    const squad = players.filter((p) => p.teamId === t.id);
    return {
      teamId: t.id,
      penalties: squad.filter((p) => p.penaltiesOrder).sort(byOrder("penaltiesOrder")).slice(0, 3),
      freeKicks: squad.filter((p) => p.freeKicksOrder).sort(byOrder("freeKicksOrder")).slice(0, 3),
      corners: squad.filter((p) => p.cornersOrder).sort(byOrder("cornersOrder")).slice(0, 3),
    };
  });
}

export type ClubAggregate = {
  teamId: number;
  played: number;
  goals: number;
  conceded: number;
  cleanSheets: number;
  failedToScore: number;
  xG: number;
  xGA: number;
  xA: number;
  yellowCards: number;
  redCards: number;
  bonus: number;
  bps: number;
  saves: number;
  tackles: number;
  cbi: number;
  penaltiesMissed: number;
  homeGoals: number;
  awayGoals: number;
  homeConceded: number;
  awayConceded: number;
  goalsPerGame: number;
  concededPerGame: number;
  squadValue: number;
  topScorerId: number | null;
  topAssisterId: number | null;
};

export function clubAggregates(teams: Team[], players: Player[], fixtures: Fixture[]): ClubAggregate[] {
  const played = playedFixtures(fixtures);
  return teams.map((t) => {
    const squad = players.filter((p) => p.teamId === t.id);
    const results = played.filter((f) => f.homeId === t.id || f.awayId === t.id).map((f) => resultFor(t.id, f));
    const sum = (k: keyof Player) => squad.reduce((a, p) => a + (Number(p[k]) || 0), 0);
    const gks = squad.filter((p) => p.position === "GKP");
    const topScorer = [...squad].sort((a, b) => b.goals - a.goals || b.xG - a.xG)[0];
    const topAssister = [...squad].sort((a, b) => b.assists - a.assists || b.xA - a.xA)[0];
    const homeRes = results.filter((r) => r.home);
    const awayRes = results.filter((r) => !r.home);
    const goals = results.reduce((a, r) => a + r.goalsFor, 0);
    const conceded = results.reduce((a, r) => a + r.goalsAgainst, 0);
    return {
      teamId: t.id,
      played: results.length,
      goals,
      conceded,
      cleanSheets: results.filter((r) => r.goalsAgainst === 0).length,
      failedToScore: results.filter((r) => r.goalsFor === 0).length,
      xG: round2(sum("xG")),
      xGA: round2(gks.reduce((a, p) => a + p.xGC, 0)),
      xA: round2(sum("xA")),
      yellowCards: sum("yellowCards"),
      redCards: sum("redCards"),
      bonus: sum("bonus"),
      bps: sum("bps"),
      saves: sum("saves"),
      tackles: sum("tackles"),
      cbi: sum("cbi"),
      penaltiesMissed: sum("penaltiesMissed"),
      homeGoals: homeRes.reduce((a, r) => a + r.goalsFor, 0),
      awayGoals: awayRes.reduce((a, r) => a + r.goalsFor, 0),
      homeConceded: homeRes.reduce((a, r) => a + r.goalsAgainst, 0),
      awayConceded: awayRes.reduce((a, r) => a + r.goalsAgainst, 0),
      goalsPerGame: results.length ? round2(goals / results.length) : 0,
      concededPerGame: results.length ? round2(conceded / results.length) : 0,
      squadValue: round2(squad.reduce((a, p) => a + p.price, 0)),
      topScorerId: topScorer && topScorer.goals > 0 ? topScorer.id : null,
      topAssisterId: topAssister && topAssister.assists > 0 ? topAssister.id : null,
    };
  });
}

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}
