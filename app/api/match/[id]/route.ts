import { findEspnMatch, getFixtures, getMatchSummary } from "@/lib/data";

/** `GET /api/match/{fplFixtureId}` → ESPN match summary (box score, events, lineups) for that fixture. */
export async function GET(_req: Request, ctx: RouteContext<"/api/match/[id]">) {
  const { id } = await ctx.params;
  try {
    const fixtures = await getFixtures();
    const fixture = fixtures.find((f) => f.id === Number(id));
    if (!fixture) return Response.json({ error: "Unknown fixture" }, { status: 404 });
    const match = await findEspnMatch(fixture);
    if (!match) return Response.json({ fixture, match: null, summary: null });
    const summary = await getMatchSummary(match.espnId);
    return Response.json({ fixture, match, summary }, { headers: { "cache-control": "public, max-age=30" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
