import { ESPN_CORE_BASE, ESPN_SITE_BASE, ESPN_V2_BASE, USER_AGENT } from "@/lib/constants";
import { EspnCorePlaySchema, EspnCorePlaysPageSchema, EspnCoreTeamStatsSchema, type EspnCorePlay, type EspnCoreTeamStats } from "../schemas/espn-core";
import {
  EspnRosterSchema,
  EspnScoreboardSchema,
  EspnStandingsSchema,
  EspnSummarySchema,
  EspnTeamsSchema,
  type EspnScoreboard,
  type EspnSummary,
} from "../schemas/espn";
import { z } from "zod";

async function getJson<T>(url: string, parse: (raw: unknown) => T): Promise<T> {
  const res = await fetch(url, {
    headers: { "user-agent": USER_AGENT, accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`ESPN ${res.status} for ${url}`);
  const raw = await res.json();
  return parse(raw);
}

/** ESPN scoreboard for a given day (YYYYMMDD). Without a date, ESPN returns the current matchday window. */
export function fetchEspnScoreboard(yyyymmdd?: string): Promise<EspnScoreboard> {
  const url = yyyymmdd ? `${ESPN_SITE_BASE}/scoreboard?dates=${yyyymmdd}` : `${ESPN_SITE_BASE}/scoreboard`;
  return getJson(url, (raw) => EspnScoreboardSchema.parse(raw));
}

/** Match summary: box score, lineups, key events, officials. */
export function fetchEspnSummary(eventId: string): Promise<EspnSummary> {
  return getJson(`${ESPN_SITE_BASE}/summary?event=${eventId}`, (raw) => EspnSummarySchema.parse(raw));
}

export function fetchEspnStandings() {
  return getJson(`${ESPN_V2_BASE}/standings`, (raw) => EspnStandingsSchema.parse(raw));
}

export function fetchEspnTeams() {
  return getJson(`${ESPN_SITE_BASE}/teams`, (raw) => EspnTeamsSchema.parse(raw));
}

export function fetchEspnRoster(espnTeamId: string): Promise<z.infer<typeof EspnRosterSchema>> {
  return getJson(`${ESPN_SITE_BASE}/teams/${espnTeamId}/roster`, (raw) => EspnRosterSchema.parse(raw));
}

/**
 * Every play in a match from ESPN's core API (paged, ~1,400 plays per match). Plays that fail validation are
 * skipped one by one rather than failing the match.
 */
export async function fetchEspnCorePlays(eventId: string): Promise<EspnCorePlay[]> {
  const plays: EspnCorePlay[] = [];
  for (let page = 1; page <= 10; page++) {
    const url = `${ESPN_CORE_BASE}/events/${eventId}/competitions/${eventId}/plays?limit=400&page=${page}`;
    const data = await getJson(url, (raw) => EspnCorePlaysPageSchema.parse(raw));
    for (const item of data.items) {
      const parsed = EspnCorePlaySchema.safeParse(item);
      if (parsed.success) plays.push(parsed.data);
    }
    if (!data.pageCount || page >= data.pageCount) break;
  }
  return plays;
}

/** One club's full statistics for one match (Opta via ESPN): xG, passing, duels, goalkeeping and more. */
export function fetchEspnCoreTeamStats(eventId: string, espnTeamId: string): Promise<EspnCoreTeamStats> {
  return getJson(`${ESPN_CORE_BASE}/events/${eventId}/competitions/${eventId}/competitors/${espnTeamId}/statistics`, (raw) => EspnCoreTeamStatsSchema.parse(raw));
}
