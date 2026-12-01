import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { SectionCard } from "@/components/section-card";
import { H2HPicker } from "@/components/h2h-picker";
import { H2HRadar } from "@/components/charts/h2h-radar";
import { FormPills } from "@/components/form-pills";
import { MatchCard } from "@/components/cards/match-card";
import { PlayerHoverCard } from "@/components/tooltips/player-hover-card";
import { StatTooltip } from "@/components/tooltips/stat-tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { getSeasonContext } from "@/lib/data/view";
import { compareClubs, headToHead } from "@/lib/data/derive/h2h";
import { leaders } from "@/lib/data/derive/leaders";
import { teamLiteMap, toFixtureLite, toPlayerLite, toTeamLite } from "@/lib/lite";
import { fmtDate, ordinal } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Head to Head" };

export default function H2HPage({ searchParams }: PageProps<"/head-to-head">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <H2H searchParams={searchParams} />
    </Suspense>
  );
}

async function H2H({ searchParams }: { searchParams: PageProps<"/head-to-head">["searchParams"] }) {
  const sp = await searchParams;
  const { teams, players, fixtures, standings } = await getSeasonContext();
  const tl = teamLiteMap(teams);
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const topTwo = standings.slice(0, 2).map((s) => tl[s.teamId].slug);
  const aSlug = one(sp.a) && teams.some((t) => t.slug === one(sp.a)) ? one(sp.a)! : topTwo[0];
  let bSlug = one(sp.b) && teams.some((t) => t.slug === one(sp.b)) ? one(sp.b)! : topTwo[1];
  if (aSlug === bSlug) bSlug = teams.find((t) => t.slug !== aSlug)!.slug;
  const A = teams.find((t) => t.slug === aSlug)!;
  const B = teams.find((t) => t.slug === bSlug)!;
  const a = tl[A.id];
  const b = tl[B.id];
  const sa = standings.find((s) => s.teamId === A.id)!;
  const sb = standings.find((s) => s.teamId === B.id)!;
  const metrics = compareClubs(A.id, B.id, teams, players, fixtures);
  const h2h = headToHead(A.id, B.id, fixtures);
  const wins = (id: number) => (id === A.id ? h2h.aWins : h2h.bWins);
  const topA = leaders(players, "goals", { limit: 3, teamId: A.id });
  const topB = leaders(players, "goals", { limit: 3, teamId: B.id });

  return (
    <div className="flex flex-col gap-4">
      <SectionCard title="Compare any two clubs" description="Season form, attacking and defensive output, discipline and this season's meetings." action={<H2HPicker clubs={teams.map(toTeamLite)} a={aSlug} b={bSlug} />}>
        <div
          className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-3 overflow-hidden rounded-xl p-5 ring-1 ring-border/60"
          style={{ background: `linear-gradient(100deg, color-mix(in oklab, ${a.primary} 55%, var(--card)) 0%, var(--card) 50%, color-mix(in oklab, ${b.primary} 55%, var(--card)) 100%)` }}
        >
          <Side team={a} standing={sa} teams={tl} align="left" />
          <div className="flex flex-col items-center gap-1 text-center">
            <div className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase">This season</div>
            <div className="text-3xl font-black tabular">
              {wins(A.id)}–{h2h.draws}–{wins(B.id)}
            </div>
            <div className="text-[10px] text-muted-foreground">W–D–W</div>
            <div className="text-[10px] text-muted-foreground">
              Goals {h2h.aGoals}–{h2h.bGoals}
            </div>
          </div>
          <Side team={b} standing={sb} teams={tl} align="right" />
        </div>
      </SectionCard>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <SectionCard title="Metric by metric" description="Bars are proportional between the two clubs; the better side is highlighted.">
          <div className="flex flex-col gap-2.5">
            {metrics.map((m) => {
              const total = Math.abs(m.a) + Math.abs(m.b) || 1;
              const pa = (Math.abs(m.a) / total) * 100;
              const aBetter = m.higherIsBetter ? m.a > m.b : m.a < m.b;
              const bBetter = m.higherIsBetter ? m.b > m.a : m.b < m.a;
              const fmt = (v: number) => (m.decimals ? v.toFixed(m.decimals) : String(v));
              return (
                <div key={m.key} className="grid grid-cols-[3rem_1fr_3rem] items-center gap-2 text-xs">
                  <span className={cn("font-bold tabular", aBetter && "text-pl-green")}>{fmt(m.a)}</span>
                  <div className="flex flex-col gap-1">
                    <div className="text-center text-[10px] text-muted-foreground">
                      <StatTooltip glossary={m.glossary}>{m.label}</StatTooltip>
                    </div>
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full" style={{ width: `${pa}%`, background: a.chart }} />
                      <div className="h-full flex-1" style={{ background: b.chart }} />
                    </div>
                  </div>
                  <span className={cn("text-right font-bold tabular", bBetter && "text-pl-green")}>{fmt(m.b)}</span>
                </div>
              );
            })}
          </div>
        </SectionCard>
        <SectionCard title="Profile radar" description="Each axis is scaled to the stronger club">
          <H2HRadar
            metrics={metrics.filter((m) => ["points", "goals", "conceded", "xG", "xGA", "cleanSheets", "tackles", "yellowCards"].includes(m.key)).map((m) => ({ key: m.key, label: m.label, a: m.a, b: m.b, higherIsBetter: m.higherIsBetter, decimals: m.decimals }))}
            a={{ id: a.abbr, name: a.name, color: a.chart }}
            b={{ id: b.abbr, name: b.name, color: b.chart }}
          />
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Meetings this season">
          <div className="flex flex-col gap-2">
            {h2h.meetings.map((m) => (
              <MatchCard key={m.fixture.id} fixture={toFixtureLite(m.fixture)} teams={tl} showGameweek xgFor={m.fixture} />
            ))}
            {!h2h.meetings.length ? <p className="text-sm text-muted-foreground">These clubs do not meet this season.</p> : null}
            {h2h.nextMeeting ? <p className="text-xs text-muted-foreground">Next: {fmtDate(h2h.nextMeeting.kickoff, { weekday: "long", day: "numeric", month: "long" })}</p> : null}
          </div>
        </SectionCard>
        <SectionCard title="Leading scorers">
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              { t: a, list: topA },
              { t: b, list: topB },
            ].map(({ t, list }) => (
              <div key={t.id} className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <img src={t.badge} alt="" className="size-4" /> {t.shortName}
                </div>
                {list.map((r) => (
                  <div key={r.player.id} className="flex items-center justify-between rounded-md bg-muted/40 px-2 py-1 text-xs">
                    <PlayerHoverCard player={toPlayerLite(r.player)} team={t}>
                      {r.player.webName}
                    </PlayerHoverCard>
                    <span className="font-bold tabular">{r.value}</span>
                  </div>
                ))}
                {!list.length ? <span className="text-xs text-muted-foreground">No goals yet</span> : null}
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
      <div className="text-xs text-muted-foreground">
        Looking for the story behind the fixture? See <Link href="/rivalries" className="font-semibold hover:underline">Rivalries &amp; Derbies</Link>.
      </div>
    </div>
  );
}

function Side({ team, standing, teams, align }: { team: ReturnType<typeof teamLiteMap>[number]; standing: Awaited<ReturnType<typeof getSeasonContext>>["standings"][number]; teams: ReturnType<typeof teamLiteMap>; align: "left" | "right" }) {
  return (
    <div className={cn("flex items-center gap-3", align === "right" && "flex-row-reverse text-right")}>
      <Link href={`/clubs/${team.slug}`}>
        <img src={team.badge} alt="" className="size-16 drop-shadow sm:size-20" />
      </Link>
      <div className="min-w-0">
        <Link href={`/clubs/${team.slug}`} className="block truncate text-lg font-extrabold tracking-tight hover:underline sm:text-2xl">
          {team.name}
        </Link>
        <div className="text-xs text-muted-foreground">
          {ordinal(standing.rank)} · {standing.points} pts · GD {standing.gd > 0 ? "+" : ""}
          {standing.gd}
        </div>
        <div className={cn("mt-1 flex", align === "right" && "justify-end")}>
          <FormPills form={standing.form} teams={teams} />
        </div>
      </div>
    </div>
  );
}
