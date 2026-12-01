import type { NextRequest } from "next/server";
import { getPlayers, getTeams } from "@/lib/data";
import { leaders, PLAYER_STATS, type PlayerStatKey } from "@/lib/data/derive/leaders";
import type { Position } from "@/lib/data/types";

/** `GET /api/players?sort=goals&limit=20&team=1&position=FWD` */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const sort = (sp.get("sort") ?? "goals") as PlayerStatKey;
  if (!PLAYER_STATS.some((s) => s.key === sort)) {
    return Response.json({ error: `Unknown sort key. Use one of: ${PLAYER_STATS.map((s) => s.key).join(", ")}` }, { status: 400 });
  }
  const limit = Math.min(200, Math.max(1, Number(sp.get("limit") ?? 20) || 20));
  const teamId = sp.get("team") ? Number(sp.get("team")) : undefined;
  const position = (sp.get("position") ?? undefined) as Position | undefined;
  try {
    const [players, teams] = await Promise.all([getPlayers(), getTeams()]);
    const teamName = new Map(teams.map((t) => [t.id, t.name]));
    const rows = leaders(players, sort, { limit, teamId, position }).map((r) => ({
      rank: r.rank,
      value: r.value,
      id: r.player.id,
      name: r.player.knownName ?? `${r.player.firstName} ${r.player.secondName}`,
      team: teamName.get(r.player.teamId) ?? null,
      position: r.player.position,
      minutes: r.player.minutes,
      photo: r.player.photo,
    }));
    return Response.json({ sort, rows, fetchedAt: new Date().toISOString() }, { headers: { "cache-control": "public, max-age=120" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
