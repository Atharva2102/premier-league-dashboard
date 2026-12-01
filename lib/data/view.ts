import { cacheLife, cacheTag } from "next/cache";
import { getBootstrap, getFixtures, getStandings, getStandingsHistory } from "./index";
import type { Fixture, StandingRow, StandingsSnapshot, Team } from "./types";
import { playedFixtures, resultFor, latestPlayedGameweek } from "./derive/standings";
import type { BumpSeries } from "@/components/charts/position-bump";
import type { LineSeries } from "@/components/charts/points-line";
import type { FormRow } from "@/components/charts/form-grid";

/** Everything most pages need, fetched once (each getter is individually cached). */
export async function getSeasonContext() {
  const [{ teams, players, gameweeks, fetchedAt }, fixtures, standings] = await Promise.all([getBootstrap(), getFixtures(), getStandings()]);
  return { teams, players, gameweeks, fixtures, standings, fetchedAt };
}

export type NextFixtureInfo = {
  fixture: Fixture | null;
  gameweek: number | null;
  /** Fixtures in that same gameweek (for the "matchday" strip). */
  sameGameweek: Fixture[];
};

/** The next kick-off from now. Cached briefly so the countdown target stays fresh without a per-request fetch. */
export async function getNextFixture(): Promise<NextFixtureInfo> {
  "use cache";
  cacheLife("results");
  cacheTag("derived", "next-fixture");
  const fixtures = await getFixtures();
  const now = Date.now();
  const upcoming = fixtures.filter((f) => !f.finished && f.kickoff && Date.parse(f.kickoff) > now - 2 * 3600_000);
  const fixture = upcoming[0] ?? null;
  const gameweek = fixture?.gameweek ?? null;
  return { fixture, gameweek, sameGameweek: gameweek ? fixtures.filter((f) => f.gameweek === gameweek) : [] };
}

export function bumpSeries(teams: Team[], history: StandingsSnapshot[]): BumpSeries[] {
  return teams.map((t) => ({
    id: t.abbr,
    name: t.name,
    color: t.chart,
    badge: t.badge,
    ranks: history.map((h) => h.rows.find((r) => r.teamId === t.id)?.rank ?? 20),
    points: history.map((h) => h.rows.find((r) => r.teamId === t.id)?.points ?? 0),
  }));
}

export function lineSeries(teams: Team[], history: StandingsSnapshot[]): LineSeries[] {
  return teams.map((t) => ({
    id: t.abbr,
    name: t.name,
    color: t.chart,
    badge: t.badge,
    values: history.map((h) => h.rows.find((r) => r.teamId === t.id)?.points ?? 0),
  }));
}

export function formRows(teams: Team[], fixtures: Fixture[], standings: StandingRow[]): { rows: FormRow[]; gameweeks: number } {
  const last = latestPlayedGameweek(fixtures);
  const played = playedFixtures(fixtures);
  const rows: FormRow[] = standings.map((s) => {
    const t = teams.find((x) => x.id === s.teamId)!;
    const cells = Array.from({ length: last }, (_, i) => {
      const gw = i + 1;
      const f = played.find((x) => x.gameweek === gw && (x.homeId === t.id || x.awayId === t.id));
      if (!f) return { gameweek: gw, result: null, goalsFor: null, goalsAgainst: null, opponentId: null, home: null, kickoff: null };
      const r = resultFor(t.id, f);
      return { gameweek: gw, result: r.result, goalsFor: r.goalsFor, goalsAgainst: r.goalsAgainst, opponentId: r.opponentId, home: r.home, kickoff: r.kickoff };
    });
    const pointsLast5 = s.form.reduce((a, r) => a + (r.result === "W" ? 3 : r.result === "D" ? 1 : 0), 0);
    return { teamId: t.id, rank: s.rank, cells, pointsLast5 };
  });
  return { rows, gameweeks: last };
}

export async function getChartSeries() {
  const [{ teams }, history] = await Promise.all([getBootstrap(), getStandingsHistory()]);
  return { bump: bumpSeries(teams, history), line: lineSeries(teams, history), gameweeks: history.length };
}

/** Season-wide totals used by the home tiles. */
export function seasonTotals(fixtures: Fixture[]) {
  const played = playedFixtures(fixtures);
  const goals = played.reduce((a, f) => a + f.homeScore + f.awayScore, 0);
  const count = (id: "yellow_cards" | "red_cards") =>
    played.reduce((a, f) => {
      const s = f.stats.find((x) => x.identifier === id);
      return a + (s ? [...s.h, ...s.a].reduce((n, e) => n + e.value, 0) : 0);
    }, 0);
  const homeWins = played.filter((f) => f.homeScore > f.awayScore).length;
  const awayWins = played.filter((f) => f.homeScore < f.awayScore).length;
  const draws = played.length - homeWins - awayWins;
  const cleanSheets = played.reduce((a, f) => a + (f.homeScore === 0 ? 1 : 0) + (f.awayScore === 0 ? 1 : 0), 0);
  return {
    played: played.length,
    total: fixtures.length,
    goals,
    goalsPerMatch: played.length ? goals / played.length : 0,
    yellow: count("yellow_cards"),
    red: count("red_cards"),
    homeWins,
    awayWins,
    draws,
    cleanSheets,
  };
}
