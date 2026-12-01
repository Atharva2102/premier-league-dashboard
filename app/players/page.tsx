import type { Metadata } from "next";
import { Suspense } from "react";
import { PlayersGrid } from "@/components/players-grid";
import { Skeleton } from "@/components/ui/skeleton";
import { getSeasonContext } from "@/lib/data/view";
import { teamLiteMap, toPlayerLite } from "@/lib/lite";

export const metadata: Metadata = { title: "Players" };

export default function PlayersPage({ searchParams }: PageProps<"/players">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Players searchParams={searchParams} />
    </Suspense>
  );
}

async function Players({ searchParams }: { searchParams: PageProps<"/players">["searchParams"] }) {
  const sp = await searchParams;
  const { teams, players } = await getSeasonContext();
  const club = Array.isArray(sp.club) ? sp.club[0] : sp.club;
  return <PlayersGrid players={players.map(toPlayerLite)} teams={teamLiteMap(teams)} initialClub={club} />;
}
