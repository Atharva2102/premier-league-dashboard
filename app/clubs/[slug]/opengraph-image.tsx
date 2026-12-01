import { getSeasonContext } from "@/lib/data/view";
import { badgeLargeUrl } from "@/lib/data/images";
import { teamMetaBySlug } from "@/lib/data/teams";
import { ordinal } from "@/lib/format";
import { OG_CONTENT_TYPE, OG_SIZE, entityCard, inlineImage } from "@/lib/og";

export const alt = "Club season summary";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function ClubOgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const meta = teamMetaBySlug(slug);
  if (!meta) return entityCard({ eyebrow: "Clubs", title: "Premier League clubs" });

  // The card still renders from static club data if the live feed is unreachable.
  const [standing, badge] = await Promise.all([
    getSeasonContext()
      .then(({ standings }) => standings.find((s) => s.teamId === meta.fplId) ?? null)
      .catch(() => null),
    inlineImage(badgeLargeUrl(meta.code)),
  ]);

  return entityCard({
    eyebrow: meta.nickname || "Club",
    title: meta.name,
    subtitle: standing ? `${ordinal(standing.rank)} in the Premier League` : `${meta.city} · founded ${meta.founded}`,
    accent: meta.primary,
    image: badge,
    imageKind: "badge",
    stats: standing
      ? [
          { label: "Points", value: String(standing.points) },
          { label: "Played", value: String(standing.played) },
          { label: "W-D-L", value: `${standing.won}-${standing.drawn}-${standing.lost}` },
          { label: "GD", value: `${standing.gd > 0 ? "+" : ""}${standing.gd}` },
        ]
      : [],
  });
}
