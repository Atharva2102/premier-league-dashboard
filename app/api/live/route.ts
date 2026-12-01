import { getCurrentScoreboard } from "@/lib/data";

/** Current matchday from ESPN (live clock, scores, goal/card events). Polled by the Live Scores page. */
export async function GET() {
  try {
    const matches = await getCurrentScoreboard();
    const live = matches.some((m) => m.state === "in");
    return Response.json(
      { matches, live, fetchedAt: new Date().toISOString() },
      { headers: { "cache-control": live ? "public, max-age=15" : "public, max-age=60" } },
    );
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
