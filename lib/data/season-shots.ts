import { findEspnMatch, getMatchSummary } from "./index";
import type { Fixture, Shot } from "./types";

/** A shot with the match it came from, for season views. Coordinates keep the shooter attacking towards x = 100. */
export type SeasonShot = Shot & {
  fixtureId: number;
  gameweek: number | null;
  /** FPL team ids of the shooting side and its opponent. */
  teamId: number;
  opponentId: number;
  wasHome: boolean;
};

/** Runs `fn` over `items` with at most `limit` in flight (each match summary is ~7 ESPN requests). */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

/** Every shot in one finished fixture, via the same cached match summary the match page uses. A failed match is skipped. */
async function fixtureShots(f: Fixture): Promise<SeasonShot[]> {
  try {
    const match = await findEspnMatch(f);
    if (!match) return [];
    const summary = await getMatchSummary(match.espnId);
    if (!summary?.shots) return [];
    return summary.shots.shots.map((s) => {
      const wasHome = s.side === "home";
      return { ...s, fixtureId: f.id, gameweek: f.gameweek, wasHome, teamId: wasHome ? f.homeId : f.awayId, opponentId: wasHome ? f.awayId : f.homeId };
    });
  } catch {
    return [];
  }
}

async function shotsFor(fixtures: Fixture[]): Promise<SeasonShot[]> {
  const played = fixtures.filter((f) => f.finished).sort((a, b) => Date.parse(a.kickoff ?? "") - Date.parse(b.kickoff ?? ""));
  return (await mapLimit(played, 4, fixtureShots)).flat();
}

/** One player's shots this season, matched on ESPN athlete id, from the fixtures they appeared in. */
export async function getPlayerSeasonShots(espnId: string, fixtures: Fixture[]): Promise<SeasonShot[]> {
  return (await shotsFor(fixtures)).filter((s) => s.playerEspnId === espnId);
}

/** A club's shots and the shots it conceded this season. */
export async function getClubSeasonShots(teamId: number, fixtures: Fixture[]): Promise<{ for: SeasonShot[]; against: SeasonShot[] }> {
  const all = await shotsFor(fixtures.filter((f) => f.homeId === teamId || f.awayId === teamId));
  return { for: all.filter((s) => s.teamId === teamId), against: all.filter((s) => s.teamId !== teamId) };
}
