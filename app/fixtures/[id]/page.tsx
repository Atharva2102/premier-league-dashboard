import type { Metadata } from "next";
import { Suspense } from "react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Users, Whistle } from "lucide-react";
import { SectionCard } from "@/components/section-card";
import { Skeleton } from "@/components/ui/skeleton";
import { MatchCentre } from "@/components/match/match-centre";
import { findEspnMatch, getMatchSummary } from "@/lib/data";
import { getSeasonContext } from "@/lib/data/view";
import { teamLiteMap, toFixtureLite } from "@/lib/lite";
import { fmtDateTime, fmtNumber } from "@/lib/format";
import { stadiumForTeam, teamMetaByFplId } from "@/lib/data/teams";

export const metadata: Metadata = { title: "Match" };

export default function MatchPage({ params }: PageProps<"/fixtures/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Match params={params} />
    </Suspense>
  );
}

async function Match({ params }: { params: PageProps<"/fixtures/[id]">["params"] }) {
  const { id } = await params;
  const { teams, fixtures, players } = await getSeasonContext();
  const fixture = fixtures.find((f) => f.id === Number(id));
  if (!fixture) notFound();
  const tl = teamLiteMap(teams);
  const home = tl[fixture.homeId];
  const away = tl[fixture.awayId];
  const stadium = stadiumForTeam(teamMetaByFplId(fixture.homeId));
  const playerName = new Map(players.map((p) => [p.id, p.webName]));
  const fplEvents = fixture.stats
    .filter((s) => ["goals_scored", "assists", "own_goals", "yellow_cards", "red_cards", "penalties_missed", "penalties_saved"].includes(s.identifier))
    .map((s) => ({
      identifier: s.identifier,
      home: s.h.map((e) => ({ name: playerName.get(e.element) ?? `#${e.element}`, value: e.value, id: e.element })),
      away: s.a.map((e) => ({ name: playerName.get(e.element) ?? `#${e.element}`, value: e.value, id: e.element })),
    }));
  const live = fixture.started && !fixture.finished;

  return (
    <div className="flex flex-col gap-4">
      <Link href={`/fixtures?gw=${fixture.gameweek ?? ""}`} className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-3.5" /> Gameweek {fixture.gameweek ?? "?"}
      </Link>
      <div
        className="relative overflow-hidden rounded-xl p-5 ring-1 ring-border/70"
        style={{
          background: `linear-gradient(100deg, color-mix(in oklab, ${home.primary} 55%, var(--card)) 0%, var(--card) 50%, color-mix(in oklab, ${away.primary} 55%, var(--card)) 100%)`,
        }}
      >
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <Link href={`/clubs/${home.slug}`} className="flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-end sm:text-right">
            <div className="order-2 sm:order-1">
              <div className="text-lg font-extrabold tracking-tight sm:text-2xl">{home.name}</div>
              <div className="text-xs text-foreground/70">Home</div>
            </div>
            <img src={home.badge} alt="" className="order-1 size-14 sm:order-2 sm:size-20" />
          </Link>
          <div className="flex flex-col items-center">
            {fixture.started ? (
              <div className={live ? "rounded-lg bg-pl-green px-3 py-1 text-3xl font-black text-black tabular" : "text-4xl font-black tabular"}>
                {fixture.homeScore ?? 0}–{fixture.awayScore ?? 0}
              </div>
            ) : (
              <div className="text-2xl font-black">vs</div>
            )}
            <div className="mt-1 text-[11px] font-semibold text-muted-foreground">
              {live ? `LIVE · ${fixture.minutes}'` : fixture.finished ? "Full time" : fmtDateTime(fixture.kickoff)}
            </div>
            {fixture.started ? (
              <Suspense fallback={null}>
                <HeaderXg fixtureId={fixture.id} />
              </Suspense>
            ) : null}
          </div>
          <Link href={`/clubs/${away.slug}`} className="flex flex-col items-center gap-2 text-center sm:flex-row sm:text-left">
            <img src={away.badge} alt="" className="size-14 sm:size-20" />
            <div>
              <div className="text-lg font-extrabold tracking-tight sm:text-2xl">{away.name}</div>
              <div className="text-xs text-foreground/70">Away</div>
            </div>
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-foreground/80">
          {stadium ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" /> {stadium.name}, {stadium.city} · {fmtNumber(stadium.capacity)} capacity
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1">
            <Users className="size-3.5" /> {home.kit ? <img src={home.kit} alt="" className="size-6" /> : null} {away.kit ? <img src={away.kit} alt="" className="size-6" /> : null}
          </span>
          <span className="inline-flex items-center gap-1">
            <Whistle className="size-3.5" /> {fmtDateTime(fixture.kickoff)}
          </span>
        </div>
      </div>

      <Suspense fallback={<SheetSkeleton />}>
        <Sheet fixtureId={fixture.id} />
      </Suspense>

      {fplEvents.some((s) => s.home.length || s.away.length) ? (
        <SectionCard title="Match facts (FPL)" description="Goals, assists and cards as credited by the Premier League">
          {/* Categories with nothing to report are left out rather than shown as empty boxes. */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {fplEvents
              .filter((s) => s.home.length || s.away.length)
              .map((s) => (
                <div key={s.identifier} className="rounded-lg bg-muted/40 p-3.5 ring-1 ring-border/60">
                  <div className="mb-1.5 text-xs font-bold tracking-wide text-muted-foreground uppercase">{s.identifier.replace(/_/g, " ")}</div>
                  <div className="grid grid-cols-2 gap-2 text-[15px]">
                    {[s.home, s.away].map((list, i) => (
                      <div key={i} className={cn(i === 1 && "text-right")}>
                        {list.map((e) => (
                          <div key={e.id}>
                            <Link href={`/players/${e.id}`} className="font-medium hover:underline">
                              {e.name}
                            </Link>
                            {e.value > 1 ? ` ×${e.value}` : ""}
                          </div>
                        ))}
                        {!list.length ? <span className="text-muted-foreground">—</span> : null}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        </SectionCard>
      ) : null}
    </div>
  );
}

async function Sheet({ fixtureId }: { fixtureId: number }) {
  const { teams, fixtures, players } = await getSeasonContext();
  const fixture = fixtures.find((f) => f.id === fixtureId)!;
  const tl = teamLiteMap(teams);
  let summary = null;
  let match = null;
  try {
    match = await findEspnMatch(fixture);
    if (match) summary = await getMatchSummary(match.espnId);
  } catch {
    summary = null;
  }
  if (!match && !fixture.started) {
    return (
      <SectionCard title="Match sheet">
        <p className="text-sm text-muted-foreground">Team news, line-ups and the live timeline will appear here once the match gets under way.</p>
      </SectionCard>
    );
  }
  // Photos, links and FPL figures for the line-up pitch, joined on ESPN athlete id. Only the two clubs' players are
  // sent to the client.
  const lineupInfo = Object.fromEntries(
    players
      .filter((p) => p.espnId && (p.teamId === fixture.homeId || p.teamId === fixture.awayId))
      .map((p) => [p.espnId!, { id: p.id, webName: p.webName, photo: p.photo, price: p.price, goals: p.goals, assists: p.assists, points: p.totalPoints }]),
  );
  return <MatchCentre fixture={toFixtureLite(fixture)} match={match} summary={summary} teams={tl} lineupInfo={lineupInfo} />;
}

/** "xG 1.84 – 0.62" under the score; streams in after the header so the page is not held up by ESPN. */
async function HeaderXg({ fixtureId }: { fixtureId: number }) {
  const { fixtures } = await getSeasonContext();
  const fixture = fixtures.find((f) => f.id === fixtureId)!;
  let xg: { home: number; away: number } | null = null;
  try {
    const match = await findEspnMatch(fixture);
    xg = match ? ((await getMatchSummary(match.espnId))?.shots?.xg ?? null) : null;
  } catch {
    xg = null;
  }
  if (!xg) return null;
  return (
    <div className="mt-1.5 rounded-md bg-background/40 px-2 py-0.5 text-[11px] font-semibold text-foreground/85 tabular ring-1 ring-border/50">
      xG {xg.home.toFixed(2)} – {xg.away.toFixed(2)}
    </div>
  );
}

function SheetSkeleton() {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Skeleton className="h-64 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
