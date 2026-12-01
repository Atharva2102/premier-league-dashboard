import { getSeasonContext } from "@/lib/data/view";
import { badgePngUrl, playerPhotoChain } from "@/lib/data/images";
import { playerDisplayName } from "@/lib/format";
import { OG_CONTENT_TYPE, OG_SIZE, entityCard, inlineImage } from "@/lib/og";

export const alt = "Player season summary";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/** The first headshot source that actually loads. */
async function firstImage(urls: string[]) {
  for (const url of urls) {
    const data = await inlineImage(url);
    if (data) return data;
  }
  return null;
}

const POSITION: Record<string, string> = { GKP: "Goalkeeper", DEF: "Defender", MID: "Midfielder", FWD: "Forward" };

export default async function PlayerOgImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getSeasonContext().catch(() => null);
  const p = ctx?.players.find((x) => x.id === Number(id));
  if (!ctx || !p) return entityCard({ eyebrow: "Players", title: "Premier League players" });

  const team = ctx.teams.find((t) => t.id === p.teamId);
  const [photo, crest] = await Promise.all([firstImage(playerPhotoChain(p.photo)), team ? inlineImage(badgePngUrl(team.code, 100)) : null]);
  const gk = p.position === "GKP";

  return entityCard({
    eyebrow: team?.name ?? "Premier League",
    title: playerDisplayName(p),
    subtitle: [POSITION[p.position] ?? p.position, p.squadNumber ? `No. ${p.squadNumber}` : null].filter(Boolean).join(" · "),
    accent: team?.primary,
    image: photo,
    imageKind: "photo",
    crest,
    stats: gk
      ? [
          { label: "Apps", value: String(p.starts) },
          { label: "Clean sheets", value: String(p.cleanSheets) },
          { label: "Saves", value: String(p.saves) },
        ]
      : [
          { label: "Goals", value: String(p.goals) },
          { label: "Assists", value: String(p.assists) },
          { label: "xG", value: p.xG.toFixed(1) },
          { label: "Minutes", value: String(p.minutes) },
        ],
  });
}
