import type { Fixture, Player, StandingRow, Team } from "@/lib/data/types";

/** Small, serializable club shape for client components and hover cards. */
export type TeamLite = {
  id: number;
  slug: string;
  name: string;
  shortName: string;
  abbr: string;
  badge: string;
  badgePng: string;
  kit: string;
  primary: string;
  secondary: string;
  chart: string;
  nickname: string;
  stadiumId: string;
};

export function toTeamLite(t: Team): TeamLite {
  return {
    id: t.id,
    slug: t.slug,
    name: t.name,
    shortName: t.shortName,
    abbr: t.abbr,
    badge: t.badge,
    badgePng: t.badgePng,
    kit: t.kit,
    primary: t.primary,
    secondary: t.secondary,
    chart: t.chart,
    nickname: t.nickname,
    stadiumId: t.stadiumId,
  };
}

export type TeamLiteMap = Record<number, TeamLite>;

export function teamLiteMap(teams: Team[]): TeamLiteMap {
  const out: TeamLiteMap = {};
  for (const t of teams) out[t.id] = toTeamLite(t);
  return out;
}

/** Small player shape for grids, hover cards and leaderboards. */
export type PlayerLite = {
  id: number;
  name: string;
  webName: string;
  teamId: number;
  position: Player["position"];
  photo: string;
  photoSmall: string;
  squadNumber: number | null;
  goals: number;
  assists: number;
  xG: number;
  xA: number;
  minutes: number;
  starts: number;
  cleanSheets: number;
  saves: number;
  yellowCards: number;
  redCards: number;
  form: number;
  totalPoints: number;
  price: number;
  selectedBy: number;
  status: string;
  news: string;
  penaltiesOrder: number | null;
  freeKicksOrder: number | null;
  cornersOrder: number | null;
};

export function toPlayerLite(p: Player): PlayerLite {
  return {
    id: p.id,
    name: p.knownName ?? `${p.firstName} ${p.secondName}`.trim(),
    webName: p.webName,
    teamId: p.teamId,
    position: p.position,
    photo: p.photo,
    photoSmall: p.photoSmall,
    squadNumber: p.squadNumber,
    goals: p.goals,
    assists: p.assists,
    xG: p.xG,
    xA: p.xA,
    minutes: p.minutes,
    starts: p.starts,
    cleanSheets: p.cleanSheets,
    saves: p.saves,
    yellowCards: p.yellowCards,
    redCards: p.redCards,
    form: p.form,
    totalPoints: p.totalPoints,
    price: p.price,
    selectedBy: p.selectedBy,
    status: p.status,
    news: p.news,
    penaltiesOrder: p.penaltiesOrder,
    freeKicksOrder: p.freeKicksOrder,
    cornersOrder: p.cornersOrder,
  };
}

export type StandingLite = Pick<
  StandingRow,
  "teamId" | "rank" | "rankChange" | "played" | "won" | "drawn" | "lost" | "gf" | "ga" | "gd" | "points" | "form"
>;

export function toStandingLite(r: StandingRow): StandingLite {
  const { teamId, rank, rankChange, played, won, drawn, lost, gf, ga, gd, points, form } = r;
  return { teamId, rank, rankChange, played, won, drawn, lost, gf, ga, gd, points, form };
}

export type FixtureLite = Pick<
  Fixture,
  "id" | "gameweek" | "kickoff" | "homeId" | "awayId" | "homeScore" | "awayScore" | "started" | "finished" | "minutes"
>;

export function toFixtureLite(f: Fixture): FixtureLite {
  const { id, gameweek, kickoff, homeId, awayId, homeScore, awayScore, started, finished, minutes } = f;
  return { id, gameweek, kickoff, homeId, awayId, homeScore, awayScore, started, finished, minutes };
}

export function nextFixtureFor(teamId: number, fixtures: Fixture[]): Fixture | null {
  return fixtures.find((f) => !f.finished && (f.homeId === teamId || f.awayId === teamId)) ?? null;
}

export type Zone = "ucl" | "uel" | "uecl" | "mid" | "rel";

/** Position zones used by the league table and bump chart (2026/27: five UCL places). */
export function zoneFor(rank: number): Zone {
  if (rank <= 5) return "ucl";
  if (rank === 6) return "uel";
  if (rank === 7) return "uecl";
  if (rank >= 18) return "rel";
  return "mid";
}

export const ZONE_LABEL: Record<Zone, string> = {
  ucl: "Champions League",
  uel: "Europa League",
  uecl: "Conference League play-off",
  mid: "",
  rel: "Relegation",
};

export const ZONE_COLOR: Record<Zone, string> = {
  ucl: "var(--pl-green)",
  uel: "var(--pl-cyan)",
  uecl: "var(--pl-yellow)",
  mid: "transparent",
  rel: "var(--loss)",
};
