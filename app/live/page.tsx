import type { Metadata } from "next";
import { Suspense } from "react";
import { LiveBoard } from "@/components/live-board";
import { SectionCard } from "@/components/section-card";
import { MatchCard } from "@/components/cards/match-card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentScoreboard } from "@/lib/data";
import { getNextFixture, getSeasonContext } from "@/lib/data/view";
import { teamLiteMap, toFixtureLite } from "@/lib/lite";

export const metadata: Metadata = { title: "Live Scores" };

export default function LivePage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Live />
    </Suspense>
  );
}

async function Live() {
  const [{ teams }, next] = await Promise.all([getSeasonContext(), getNextFixture()]);
  const tl = teamLiteMap(teams);
  let initial: Awaited<ReturnType<typeof getCurrentScoreboard>> = [];
  try {
    initial = await getCurrentScoreboard();
  } catch {
    initial = [];
  }
  return (
    <div className="flex flex-col gap-4">
      <LiveBoard initial={initial} teams={tl} />
      {next.sameGameweek.length ? (
        <SectionCard title={`Gameweek ${next.gameweek} fixtures`} href={`/fixtures?gw=${next.gameweek}`} hrefLabel="Full gameweek">
          <div className="grid gap-2 lg:grid-cols-2">
            {next.sameGameweek.map((f) => (
              <MatchCard key={f.id} fixture={toFixtureLite(f)} teams={tl} />
            ))}
          </div>
        </SectionCard>
      ) : null}
    </div>
  );
}
