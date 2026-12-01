import { getStandings, getTeams } from "@/lib/data";

export async function GET() {
  try {
    const [rows, teams] = await Promise.all([getStandings(), getTeams()]);
    const byId = new Map(teams.map((t) => [t.id, t]));
    return Response.json(
      {
        standings: rows.map((r) => ({ ...r, team: byId.get(r.teamId)?.name ?? null, abbr: byId.get(r.teamId)?.abbr ?? null })),
        fetchedAt: new Date().toISOString(),
      },
      { headers: { "cache-control": "public, max-age=60" } },
    );
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
