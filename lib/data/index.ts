import { cacheLife, cacheTag } from "next/cache";
import { fetchFplBootstrap, fetchFplElementSummary, fetchFplFixtures } from "./sources/fpl";
import { fetchEspnCorePlays, fetchEspnCoreTeamStats, fetchEspnRoster, fetchEspnScoreboard, fetchEspnSummary } from "./sources/espn";
import { normalizeBootstrap, normalizeFixtures } from "./normalize/fpl";
import { normalizeLiveMatch, normalizeSummary, normalizeTeamStats, type CoreExtras } from "./normalize/espn";
import type { EspnSummary } from "./schemas/espn";
import type { Bootstrap, Fixture, LiveMatch, MatchSummary, Player, StandingRow, StandingsSnapshot, Team } from "./types";
import { currentStandings, latestPlayedGameweek, standingsHistory } from "./derive/standings";
import { seasonRecords } from "./derive/records";
import type { FplElementSummary } from "./schemas/fpl";
import { matchRosterEntries, type RosterEntry } from "./derive/shirt-numbers";
import { TEAM_META } from "./teams";

export type { Bootstrap, Fixture, LiveMatch, MatchSummary, Player, StandingRow, StandingsSnapshot, Team };

/** Teams, players and gameweeks from the official FPL API. Revalidates every 5 minutes. */
export async function getBootstrap(): Promise<Bootstrap> {
  "use cache";
  cacheLife("stats");
  cacheTag("fpl", "bootstrap");
  const [raw, rosters] = await Promise.all([fetchFplBootstrap(), getRosterNumbers()]);
  const bootstrap = normalizeBootstrap(raw);
  // FPL sends squad_number: null for everyone this season; fill the gaps from ESPN's club rosters, and keep
  // ESPN's athlete id so per-shot data (which only carries ESPN ids) can be joined to FPL players.
  const entries = matchRosterEntries(bootstrap.players, rosters);
  for (const p of bootstrap.players) {
    p.squadNumber ??= entries[p.id]?.jersey ?? null;
    p.espnId = entries[p.id]?.espnId ?? null;
  }
  return bootstrap;
}

/** Shirt numbers per FPL team id, from ESPN's rosters. A club whose roster fails to load is simply left out. */
export async function getRosterNumbers(): Promise<Record<number, RosterEntry[]>> {
  "use cache";
  cacheLife("settled");
  cacheTag("espn", "roster-numbers");
  const settled = await Promise.allSettled(TEAM_META.map((t) => fetchEspnRoster(t.espnId)));
  const out: Record<number, RosterEntry[]> = {};
  settled.forEach((s, i) => {
    if (s.status !== "fulfilled") return;
    out[TEAM_META[i].fplId] = s.value.athletes.map((a) => {
      const jersey = Number(a.jersey);
      return { name: a.displayName, jersey: a.jersey && Number.isInteger(jersey) && jersey > 0 ? jersey : null, espnId: a.id };
    });
  });
  return out;
}

/** Every fixture of the season. Revalidates every 2 minutes (30 s while a match is live). */
export async function getFixtures(): Promise<Fixture[]> {
  "use cache";
  cacheTag("fpl", "fixtures");
  const raw = await fetchFplFixtures();
  const fixtures = normalizeFixtures(raw);
  if (fixtures.some((f) => f.started && !f.finished)) cacheLife("live");
  else cacheLife("results");
  return fixtures;
}

export async function getTeams(): Promise<Team[]> {
  return (await getBootstrap()).teams;
}

export async function getPlayers(): Promise<Player[]> {
  return (await getBootstrap()).players;
}

export async function getTeamBySlug(slug: string): Promise<Team | null> {
  const teams = await getTeams();
  return teams.find((t) => t.slug === slug) ?? null;
}

export async function getTeamById(id: number): Promise<Team | null> {
  const teams = await getTeams();
  return teams.find((t) => t.id === id) ?? null;
}

export async function getPlayerById(id: number): Promise<Player | null> {
  const players = await getPlayers();
  return players.find((p) => p.id === id) ?? null;
}

export async function getStandings(): Promise<StandingRow[]> {
  "use cache";
  cacheLife("results");
  cacheTag("derived", "standings");
  const [{ teams }, fixtures] = await Promise.all([getBootstrap(), getFixtures()]);
  return currentStandings(teams, fixtures);
}

export async function getStandingsHistory(): Promise<StandingsSnapshot[]> {
  "use cache";
  cacheLife("results");
  cacheTag("derived", "standings-history");
  const [{ teams }, fixtures] = await Promise.all([getBootstrap(), getFixtures()]);
  return standingsHistory(teams, fixtures);
}

export async function getRecords() {
  "use cache";
  cacheLife("results");
  cacheTag("derived", "records");
  const [{ teams, players }, fixtures] = await Promise.all([getBootstrap(), getFixtures()]);
  return seasonRecords(teams, players, fixtures);
}

export async function getCurrentGameweek() {
  const { gameweeks } = await getBootstrap();
  const fixtures = await getFixtures();
  const current = gameweeks.find((g) => g.isCurrent) ?? null;
  const next = gameweeks.find((g) => g.isNext) ?? null;
  return { current, next, latestPlayed: latestPlayedGameweek(fixtures), gameweeks };
}

/** Per-gameweek history for a player (FPL element summary). */
export async function getPlayerHistory(playerId: number): Promise<FplElementSummary> {
  "use cache";
  cacheLife("stats");
  cacheTag("fpl", `player-${playerId}`);
  return fetchFplElementSummary(playerId);
}

function yyyymmdd(d: Date) {
  return d.toISOString().slice(0, 10).replace(/-/g, "");
}

/** ESPN scoreboard for one day. Live matches revalidate every 30 s; settled days for an hour. */
export async function getScoreboardForDate(date: string): Promise<LiveMatch[]> {
  "use cache";
  cacheTag("espn", `scoreboard-${date}`);
  const raw = await fetchEspnScoreboard(date);
  const matches = raw.events.map(normalizeLiveMatch).filter((m): m is LiveMatch => m !== null);
  const anyLive = matches.some((m) => m.state === "in");
  const anyUpcomingToday = matches.some((m) => m.state === "pre");
  if (anyLive) cacheLife("live");
  else if (anyUpcomingToday) cacheLife("results");
  else cacheLife("settled");
  return matches;
}

/** ESPN's default scoreboard window (the current matchday). */
export async function getCurrentScoreboard(): Promise<LiveMatch[]> {
  "use cache";
  cacheTag("espn", "scoreboard-current");
  const raw = await fetchEspnScoreboard();
  const matches = raw.events.map(normalizeLiveMatch).filter((m): m is LiveMatch => m !== null);
  if (matches.some((m) => m.state === "in")) cacheLife("live");
  else cacheLife("results");
  return matches;
}

/** The ESPN match that corresponds to an FPL fixture, matched on kickoff date and the two clubs. */
export async function findEspnMatch(fixture: Fixture): Promise<LiveMatch | null> {
  if (!fixture.kickoff) return null;
  const matches = await getScoreboardForDate(yyyymmdd(new Date(fixture.kickoff)));
  return (
    matches.find(
      (m) =>
        (m.home.teamId === fixture.homeId && m.away.teamId === fixture.awayId) ||
        (m.home.teamId === fixture.awayId && m.away.teamId === fixture.homeId),
    ) ?? null
  );
}

export async function getMatchSummary(espnId: string): Promise<MatchSummary | null> {
  "use cache";
  cacheTag("espn", `summary-${espnId}`);
  const raw = await fetchEspnSummary(espnId);
  const summary = normalizeSummary(raw, await getCoreExtras(espnId, raw));
  if (summary && summary.state !== "post") cacheLife("live");
  else if (summary && Date.now() - Date.parse(summary.date) > 30 * 3600_000) cacheLife("archive");
  else cacheLife("settled");
  return summary;
}

/** Opta xG for both sides of one match (2 small requests), for result cards. Null if ESPN has none. */
export async function getMatchXg(espnId: string, homeEspnId: string, awayEspnId: string, kickoff: string): Promise<{ home: number; away: number } | null> {
  "use cache";
  cacheTag("espn", `xg-${espnId}`);
  if (Date.now() - Date.parse(kickoff) > 30 * 3600_000) cacheLife("archive");
  else cacheLife("settled");
  const [h, a] = await Promise.all([fetchEspnCoreTeamStats(espnId, homeEspnId).catch(() => null), fetchEspnCoreTeamStats(espnId, awayEspnId).catch(() => null)]);
  const home = h ? normalizeTeamStats(h).expectedGoals : undefined;
  const away = a ? normalizeTeamStats(a).expectedGoals : undefined;
  return home !== undefined && away !== undefined ? { home, away } : null;
}

/** xG for a finished FPL fixture, or null. Never throws: a card without xG is fine. */
export async function getFixtureXg(fixture: Fixture): Promise<{ home: number; away: number } | null> {
  if (!fixture.finished || !fixture.kickoff) return null;
  try {
    const match = await findEspnMatch(fixture);
    if (!match) return null;
    const xg = await getMatchXg(match.espnId, match.home.espnId, match.away.espnId, fixture.kickoff);
    // ESPN lists the same two clubs; flip if its home side is FPL's away side.
    return xg && match.home.teamId !== fixture.homeId ? { home: xg.away, away: xg.home } : xg;
  } catch {
    return null;
  }
}

/**
 * Opta xG per shot and full team statistics from ESPN's core API. Called inside getMatchSummary's cache entry, so
 * it refreshes with the summary. Each part fails independently: no plays → shots fall back to the commentary
 * feed with our xG estimate; no stats → the advanced stat sections are hidden.
 */
async function getCoreExtras(espnId: string, raw: EspnSummary): Promise<CoreExtras> {
  const comp = raw.header.competitions[0];
  const homeId = comp?.competitors.find((c) => c.homeAway === "home")?.team.id;
  const awayId = comp?.competitors.find((c) => c.homeAway === "away")?.team.id;
  const state = comp?.status?.type.state;
  if (state === "pre" || !homeId || !awayId) return { plays: null, stats: null };
  const [plays, home, away] = await Promise.all([
    fetchEspnCorePlays(espnId).catch(() => null),
    fetchEspnCoreTeamStats(espnId, homeId).catch(() => null),
    fetchEspnCoreTeamStats(espnId, awayId).catch(() => null),
  ]);
  return { plays, stats: home && away ? { home: normalizeTeamStats(home), away: normalizeTeamStats(away) } : null };
}

/** All ESPN matches for the days on which Premier League fixtures have been played (for venue, attendance, events). */
export async function getSeasonMatches(): Promise<LiveMatch[]> {
  "use cache";
  cacheLife("results");
  cacheTag("espn", "season-matches");
  const fixtures = await getFixtures();
  const now = Date.now();
  const dates = Array.from(
    new Set(
      fixtures
        .filter((f) => f.kickoff && Date.parse(f.kickoff) <= now + 6 * 3600_000)
        .map((f) => yyyymmdd(new Date(f.kickoff!))),
    ),
  );
  const results: LiveMatch[] = [];
  const batch = 6;
  for (let i = 0; i < dates.length; i += batch) {
    const chunk = dates.slice(i, i + batch);
    const settled = await Promise.allSettled(chunk.map((d) => getScoreboardForDate(d)));
    for (const s of settled) if (s.status === "fulfilled") results.push(...s.value);
  }
  return results;
}

/** Match summaries for every completed match (box score stats). Fetched in small batches and cached for an hour. */
export async function getSeasonMatchSummaries(): Promise<MatchSummary[]> {
  "use cache";
  cacheLife("settled");
  cacheTag("espn", "season-summaries");
  const matches = (await getSeasonMatches()).filter((m) => m.state === "post");
  const out: MatchSummary[] = [];
  const batch = 8;
  for (let i = 0; i < matches.length; i += batch) {
    const chunk = matches.slice(i, i + batch);
    const settled = await Promise.allSettled(chunk.map((m) => getMatchSummary(m.espnId)));
    for (const s of settled) if (s.status === "fulfilled" && s.value) out.push(s.value);
  }
  return out;
}

export async function getRoster(espnTeamId: string) {
  "use cache";
  cacheLife("settled");
  cacheTag("espn", `roster-${espnTeamId}`);
  try {
    return await fetchEspnRoster(espnTeamId);
  } catch {
    return { athletes: [], coach: [] };
  }
}
