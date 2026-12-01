import type { Metadata } from "next";
import { Suspense } from "react";
import { StadiumsExplorer } from "@/components/stadiums-explorer";
import { Skeleton } from "@/components/ui/skeleton";
import { getSeasonContext } from "@/lib/data/view";
import { STADIUMS } from "@/lib/data/teams";
import { teamLiteMap } from "@/lib/lite";
import { fmtNumber } from "@/lib/format";
import { GOOGLE_3D_ENABLED } from "@/components/map/google-3d";

export const metadata: Metadata = { title: "Stadiums" };

export default function StadiumsPage({ searchParams }: PageProps<"/stadiums">) {
  return (
    <Suspense fallback={<Skeleton className="h-[520px] w-full" />}>
      <Stadiums searchParams={searchParams} />
    </Suspense>
  );
}

async function Stadiums({ searchParams }: { searchParams: PageProps<"/stadiums">["searchParams"] }) {
  const sp = await searchParams;
  const focus = Array.isArray(sp.focus) ? sp.focus[0] : sp.focus;
  const { teams } = await getSeasonContext();
  const tl = teamLiteMap(teams);
  const items = STADIUMS.map((s) => ({ stadium: s, team: Object.values(tl).find((t) => t.stadiumId === s.id || t.slug === s.club) ?? null }));
  const total = STADIUMS.reduce((a, s) => a + s.capacity, 0);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-extrabold tracking-tight">Every Premier League ground</h2>
        <p className="text-xs text-muted-foreground">
          20 stadiums · combined capacity {fmtNumber(total)} · {GOOGLE_3D_ENABLED ? "3D imagery by Google" : "satellite imagery by Esri"}, photos from Wikimedia Commons under their stated licences.
        </p>
      </div>
      <StadiumsExplorer items={items} initialId={focus && STADIUMS.some((s) => s.id === focus) ? focus : undefined} />
    </div>
  );
}
