import type { NextRequest } from "next/server";
import { getFixtures, getTeams } from "@/lib/data";

/** `GET /api/fixtures?gw=11` (omit `gw` for the whole season). */
export async function GET(req: NextRequest) {
  const gw = req.nextUrl.searchParams.get("gw");
  try {
    const [fixtures, teams] = await Promise.all([getFixtures(), getTeams()]);
    const abbr = new Map(teams.map((t) => [t.id, t.abbr]));
    const rows = fixtures
      .filter((f) => !gw || f.gameweek === Number(gw))
      .map((f) => ({
        id: f.id,
        gameweek: f.gameweek,
        kickoff: f.kickoff,
        home: abbr.get(f.homeId),
        away: abbr.get(f.awayId),
        homeScore: f.homeScore,
        awayScore: f.awayScore,
        started: f.started,
        finished: f.finished,
        minutes: f.minutes,
      }));
    return Response.json({ fixtures: rows, fetchedAt: new Date().toISOString() }, { headers: { "cache-control": "public, max-age=60" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
