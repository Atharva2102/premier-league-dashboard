import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";
import { NAV_ITEMS } from "@/lib/nav";
import { getBootstrap } from "@/lib/data";
import { RIVALRIES, TEAM_META } from "@/lib/data/teams";

type Entry = MetadataRoute.Sitemap[number];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entry = (path: string, changeFrequency: Entry["changeFrequency"], priority: number): Entry => ({
    url: `${SITE_URL}${path}`,
    changeFrequency,
    priority,
  });

  // Players come from the live feed; if it is unreachable the sitemap still lists everything else.
  const players = await getBootstrap()
    .then((b) => b.players.filter((p) => p.minutes > 0))
    .catch(() => []);

  return [
    ...NAV_ITEMS.map((n) => entry(n.href === "/" ? "" : n.href, n.href === "/live" ? "always" : "hourly", n.href === "/" ? 1 : 0.8)),
    ...TEAM_META.map((t) => entry(`/clubs/${t.slug}`, "daily", 0.7)),
    ...RIVALRIES.map((r) => entry(`/rivalries/${r.id}`, "weekly", 0.6)),
    ...players.map((p) => entry(`/players/${p.id}`, "daily", 0.4)),
    entry("/changelog", "monthly", 0.2),
    entry("/legals", "yearly", 0.2),
  ];
}
