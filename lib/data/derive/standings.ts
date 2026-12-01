import type { Fixture, FormEntry, ResultLetter, StandingRow, StandingsSnapshot, Team } from "../types";

export function isPlayed(f: Fixture): f is Fixture & { homeScore: number; awayScore: number } {
  return f.finished && f.homeScore !== null && f.awayScore !== null;
}

export function playedFixtures(fixtures: Fixture[], upToGameweek?: number): Array<Fixture & { homeScore: number; awayScore: number }> {
  return fixtures.filter(isPlayed).filter((f) => upToGameweek === undefined || (f.gameweek ?? 0) <= upToGameweek);
}

export function resultFor(teamId: number, f: Fixture & { homeScore: number; awayScore: number }): FormEntry {
  const home = f.homeId === teamId;
  const gf = home ? f.homeScore : f.awayScore;
  const ga = home ? f.awayScore : f.homeScore;
  const result: ResultLetter = gf > ga ? "W" : gf < ga ? "L" : "D";
  return {
    fixtureId: f.id,
    gameweek: f.gameweek,
    kickoff: f.kickoff,
    opponentId: home ? f.awayId : f.homeId,
    home,
    goalsFor: gf,
    goalsAgainst: ga,
    result,
  };
}

export function formFor(teamId: number, fixtures: Fixture[], n = 5, upToGameweek?: number): FormEntry[] {
  return playedFixtures(fixtures, upToGameweek)
    .filter((f) => f.homeId === teamId || f.awayId === teamId)
    .map((f) => resultFor(teamId, f))
    .slice(-n);
}

type Split = { played: number; won: number; drawn: number; lost: number; gf: number; ga: number; points: number };
const emptySplit = (): Split => ({ played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0 });

export function buildStandings(
  teams: Team[],
  fixtures: Fixture[],
  opts: { upToGameweek?: number; previous?: StandingRow[] } = {},
): StandingRow[] {
  const acc = new Map<number, { home: Split; away: Split }>();
  for (const t of teams) acc.set(t.id, { home: emptySplit(), away: emptySplit() });

  for (const f of playedFixtures(fixtures, opts.upToGameweek)) {
    const h = acc.get(f.homeId);
    const a = acc.get(f.awayId);
    if (!h || !a) continue;
    h.home.played++;
    a.away.played++;
    h.home.gf += f.homeScore;
    h.home.ga += f.awayScore;
    a.away.gf += f.awayScore;
    a.away.ga += f.homeScore;
    if (f.homeScore > f.awayScore) {
      h.home.won++;
      h.home.points += 3;
      a.away.lost++;
    } else if (f.homeScore < f.awayScore) {
      a.away.won++;
      a.away.points += 3;
      h.home.lost++;
    } else {
      h.home.drawn++;
      a.away.drawn++;
      h.home.points++;
      a.away.points++;
    }
  }

  const nameOf = new Map(teams.map((t) => [t.id, t.name]));
  const rows: StandingRow[] = teams.map((t) => {
    const s = acc.get(t.id)!;
    const sum = (k: keyof Split) => s.home[k] + s.away[k];
    const played = sum("played");
    const points = sum("points");
    return {
      teamId: t.id,
      rank: 0,
      rankChange: 0,
      played,
      won: sum("won"),
      drawn: sum("drawn"),
      lost: sum("lost"),
      gf: sum("gf"),
      ga: sum("ga"),
      gd: sum("gf") - sum("ga"),
      points,
      ppg: played ? Math.round((points / played) * 100) / 100 : 0,
      form: formFor(t.id, fixtures, 5, opts.upToGameweek),
      home: s.home,
      away: s.away,
    };
  });

  rows.sort(
    (x, y) =>
      y.points - x.points ||
      y.gd - x.gd ||
      y.gf - x.gf ||
      (nameOf.get(x.teamId) ?? "").localeCompare(nameOf.get(y.teamId) ?? ""),
  );
  rows.forEach((r, i) => (r.rank = i + 1));

  if (opts.previous) {
    const prevRank = new Map(opts.previous.map((r) => [r.teamId, r.rank]));
    for (const r of rows) {
      const p = prevRank.get(r.teamId);
      r.rankChange = p === undefined ? 0 : p - r.rank;
    }
  }
  return rows;
}

/** Highest gameweek that has at least one finished fixture. */
export function latestPlayedGameweek(fixtures: Fixture[]): number {
  return fixtures.filter(isPlayed).reduce((m, f) => Math.max(m, f.gameweek ?? 0), 0);
}

/** Table after each gameweek from 1 to the latest played gameweek. */
export function standingsHistory(teams: Team[], fixtures: Fixture[]): StandingsSnapshot[] {
  const last = latestPlayedGameweek(fixtures);
  const out: StandingsSnapshot[] = [];
  let previous: StandingRow[] | undefined;
  for (let gw = 1; gw <= last; gw++) {
    const rows = buildStandings(teams, fixtures, { upToGameweek: gw, previous });
    out.push({ gameweek: gw, rows });
    previous = rows;
  }
  return out;
}

/** Current table with rank change vs. the previous gameweek. */
export function currentStandings(teams: Team[], fixtures: Fixture[]): StandingRow[] {
  const last = latestPlayedGameweek(fixtures);
  const previous = last > 1 ? buildStandings(teams, fixtures, { upToGameweek: last - 1 }) : undefined;
  return buildStandings(teams, fixtures, { previous });
}

export type Streak = { type: "W" | "D" | "L" | "unbeaten" | "winless" | "scoring" | "cleanSheet"; length: number };

export function streaksFor(teamId: number, fixtures: Fixture[]): { current: Streak[]; longestWin: number; longestUnbeaten: number } {
  const results = playedFixtures(fixtures)
    .filter((f) => f.homeId === teamId || f.awayId === teamId)
    .map((f) => resultFor(teamId, f));
  const current: Streak[] = [];
  const count = (pred: (r: FormEntry) => boolean) => {
    let n = 0;
    for (let i = results.length - 1; i >= 0 && pred(results[i]); i--) n++;
    return n;
  };
  const w = count((r) => r.result === "W");
  const d = count((r) => r.result === "D");
  const l = count((r) => r.result === "L");
  if (w) current.push({ type: "W", length: w });
  if (d) current.push({ type: "D", length: d });
  if (l) current.push({ type: "L", length: l });
  const unbeaten = count((r) => r.result !== "L");
  const winless = count((r) => r.result !== "W");
  if (unbeaten > w) current.push({ type: "unbeaten", length: unbeaten });
  if (winless > l) current.push({ type: "winless", length: winless });
  const scoring = count((r) => r.goalsFor > 0);
  if (scoring >= 3) current.push({ type: "scoring", length: scoring });
  const cs = count((r) => r.goalsAgainst === 0);
  if (cs >= 2) current.push({ type: "cleanSheet", length: cs });

  let longestWin = 0;
  let longestUnbeaten = 0;
  let cw = 0;
  let cu = 0;
  for (const r of results) {
    cw = r.result === "W" ? cw + 1 : 0;
    cu = r.result !== "L" ? cu + 1 : 0;
    longestWin = Math.max(longestWin, cw);
    longestUnbeaten = Math.max(longestUnbeaten, cu);
  }
  return { current, longestWin, longestUnbeaten };
}

/** Points earned per gameweek per team (null for blank weeks), for heatmaps. */
export function pointsByGameweek(teams: Team[], fixtures: Fixture[]): { teamId: number; points: (number | null)[] }[] {
  const last = latestPlayedGameweek(fixtures);
  return teams.map((t) => {
    const points: (number | null)[] = Array.from({ length: last }, () => null);
    for (const f of playedFixtures(fixtures)) {
      if (f.homeId !== t.id && f.awayId !== t.id) continue;
      const gw = f.gameweek ?? 0;
      if (gw < 1 || gw > last) continue;
      const r = resultFor(t.id, f);
      points[gw - 1] = (points[gw - 1] ?? 0) + (r.result === "W" ? 3 : r.result === "D" ? 1 : 0);
    }
    return { teamId: t.id, points };
  });
}
