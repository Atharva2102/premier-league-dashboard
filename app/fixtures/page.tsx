import type { Metadata } from "next";
import { Suspense } from "react";
import { SectionCard } from "@/components/section-card";
import { MatchCard } from "@/components/cards/match-card";
import { GameweekNav } from "@/components/gameweek-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { getSeasonContext } from "@/lib/data/view";
import { teamLiteMap, toFixtureLite } from "@/lib/lite";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Fixtures & Results" };

export default function FixturesPage({ searchParams }: PageProps<"/fixtures">) {
  return (
    <Suspense fallback={<FixturesSkeleton />}>
      <Fixtures searchParams={searchParams} />
    </Suspense>
  );
}

async function Fixtures({ searchParams }: { searchParams: PageProps<"/fixtures">["searchParams"] }) {
  const sp = await searchParams;
  const { teams, fixtures, gameweeks } = await getSeasonContext();
  const tl = teamLiteMap(teams);
  const fallback = gameweeks.find((g) => g.isCurrent)?.id ?? gameweeks.find((g) => g.isNext)?.id ?? 1;
  const requested = Number(Array.isArray(sp.gw) ? sp.gw[0] : sp.gw);
  const gw = Number.isInteger(requested) && requested >= 1 && requested <= gameweeks.length ? requested : fallback;
  const list = fixtures.filter((f) => f.gameweek === gw);
  const byDate = new Map<string, typeof list>();
  for (const f of list) {
    const key = f.kickoff ? fmtDate(f.kickoff, { weekday: "long", day: "numeric", month: "long" }) : "Date to be confirmed";
    byDate.set(key, [...(byDate.get(key) ?? []), f]);
  }
  const gwInfo = gameweeks.find((g) => g.id === gw);
  const played = list.filter((f) => f.finished).length;
  const labels: Record<number, string> = {};
  for (const g of gameweeks) labels[g.id] = g.finished ? "done" : g.isCurrent ? "current" : g.isNext ? "next" : "";
  return (
    <div className="flex flex-col gap-4">
      <SectionCard
        title={`Gameweek ${gw}`}
        description={gwInfo ? `${played} of ${list.length} played · deadline ${fmtDate(gwInfo.deadline, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} UK` : undefined}
        action={<GameweekNav gameweek={gw} total={gameweeks.length} basePath="/fixtures" labels={labels} />}
      >
        <div className="flex flex-col gap-4">
          {[...byDate.entries()].map(([date, items]) => (
            <div key={date} className="flex flex-col gap-2">
              <div className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{date}</div>
              <div className="grid gap-2 lg:grid-cols-2">
                {items.map((f) => (
                  <MatchCard key={f.id} fixture={toFixtureLite(f)} teams={tl} xgFor={f} />
                ))}
              </div>
            </div>
          ))}
          {!list.length ? <div className="py-8 text-center text-sm text-muted-foreground">No fixtures scheduled for this gameweek yet.</div> : null}
        </div>
      </SectionCard>
    </div>
  );
}

function FixturesSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-10 w-64" />
      <div className="grid gap-2 lg:grid-cols-2">
        {Array.from({ length: 10 }, (_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    </div>
  );
}
