import { FPL_BASE, USER_AGENT } from "@/lib/constants";
import {
  FplBootstrapSchema,
  FplElementSummarySchema,
  FplFixturesSchema,
  type FplBootstrap,
  type FplElementSummary,
  type FplFixture,
} from "../schemas/fpl";

async function getJson<T>(url: string, parse: (raw: unknown) => T): Promise<T> {
  const res = await fetch(url, {
    headers: { "user-agent": USER_AGENT, accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`FPL ${res.status} for ${url}`);
  const raw = await res.json();
  return parse(raw);
}

/** Official Fantasy Premier League bootstrap: teams, players, gameweeks. ~1.8 MB. */
export function fetchFplBootstrap(): Promise<FplBootstrap> {
  return getJson(`${FPL_BASE}/bootstrap-static/`, (raw) => FplBootstrapSchema.parse(raw));
}

/** All fixtures for the season (or one gameweek when `event` is given). */
export function fetchFplFixtures(event?: number): Promise<FplFixture[]> {
  const url = event ? `${FPL_BASE}/fixtures/?event=${event}` : `${FPL_BASE}/fixtures/`;
  return getJson(url, (raw) => FplFixturesSchema.parse(raw));
}

/** Per-gameweek history for one player. */
export function fetchFplElementSummary(playerId: number): Promise<FplElementSummary> {
  return getJson(`${FPL_BASE}/element-summary/${playerId}/`, (raw) => FplElementSummarySchema.parse(raw));
}
