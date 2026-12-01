import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Flame, Swords } from "lucide-react";
import { SectionCard } from "@/components/section-card";
import { MatchCard } from "@/components/cards/match-card";
import { FormPills } from "@/components/form-pills";
import { Button } from "@/components/ui/button";
import { getSeasonContext } from "@/lib/data/view";
import { headToHead } from "@/lib/data/derive/h2h";
import { RIVALRIES } from "@/lib/data/teams";
import { teamLiteMap, toFixtureLite } from "@/lib/lite";
import { fmtDate, ordinal } from "@/lib/format";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return RIVALRIES.map((r) => ({ id: r.id }));
}

export async function generateMetadata({ params }: PageProps<"/rivalries/[id]">): Promise<Metadata> {
  const { id } = await params;
  const r = RIVALRIES.find((x) => x.id === id);
  return r ? { title: r.name, description: r.tagline } : { title: "Rivalry" };
}

export default async function RivalryPage({ params }: PageProps<"/rivalries/[id]">) {
  const { id } = await params;
  const r = RIVALRIES.find((x) => x.id === id);
  if (!r) notFound();
  const { teams, fixtures, standings } = await getSeasonContext();
  const tl = teamLiteMap(teams);
  const A = teams.find((t) => t.slug === r.teams[0]);
  const B = teams.find((t) => t.slug === r.teams[1]);
  if (!A || !B) notFound();
  const a = tl[A.id];
  const b = tl[B.id];
  const sa = standings.find((s) => s.teamId === A.id);
  const sb = standings.find((s) => s.teamId === B.id);
  const h = headToHead(A.id, B.id, fixtures);

  return (
    <div className="flex flex-col gap-4">
      <Link href="/rivalries" className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-3.5" /> All rivalries
      </Link>
      <div
        className="relative overflow-hidden rounded-2xl p-6 ring-1 ring-border/70"
        style={{ background: `linear-gradient(100deg, color-mix(in oklab, ${a.primary} 60%, #0d0612) 0%, var(--card) 50%, color-mix(in oklab, ${b.primary} 60%, #0d0612) 100%)` }}
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex items-center gap-1" aria-label={`Heat ${r.heat} of 5`}>
            {Array.from({ length: 5 }, (_, i) => (
              <Flame key={i} className={cn("size-4", i < r.heat ? "fill-pl-pink text-pl-pink" : "text-foreground/25")} />
            ))}
          </div>
          <div className="flex items-center gap-6 sm:gap-12">
            <Link href={`/clubs/${a.slug}`} className="flex flex-col items-center gap-2">
              <img src={a.badge} alt="" className="size-20 drop-shadow-xl sm:size-28" />
              <span className="text-sm font-bold">{a.name}</span>
              <span className="text-[11px] text-muted-foreground">{sa ? `${ordinal(sa.rank)} · ${sa.points} pts` : ""}</span>
            </Link>
            <span className="flex size-12 items-center justify-center rounded-full bg-background/70 ring-1 ring-border backdrop-blur">
              <Swords className="size-5" />
            </span>
            <Link href={`/clubs/${b.slug}`} className="flex flex-col items-center gap-2">
              <img src={b.badge} alt="" className="size-20 drop-shadow-xl sm:size-28" />
              <span className="text-sm font-bold">{b.name}</span>
              <span className="text-[11px] text-muted-foreground">{sb ? `${ordinal(sb.rank)} · ${sb.points} pts` : ""}</span>
            </Link>
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{r.name}</h1>
            <p className="mt-1 text-sm text-foreground/75">{r.tagline}</p>
            <p className="mt-1 text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">Since {r.since}</p>
          </div>
          <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`/head-to-head?a=${a.slug}&b=${b.slug}`} />}>
            Full head-to-head comparison
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <SectionCard title="The story">
          <p className="text-sm leading-relaxed text-foreground/85">{r.story}</p>
          {r.facts.length ? (
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {r.facts.map((f, i) => (
                <li key={i} className="rounded-lg bg-muted/40 px-3 py-2 text-xs leading-snug ring-1 ring-border/60">
                  {f}
                </li>
              ))}
            </ul>
          ) : null}
        </SectionCard>
        <SectionCard title="This season" description={`${a.abbr} ${h.aWins} · draws ${h.draws} · ${b.abbr} ${h.bWins}`}>
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="mb-1 flex items-center gap-1.5 font-bold">
                  <img src={a.badge} alt="" className="size-4" /> {a.abbr} form
                </div>
                {sa ? <FormPills form={sa.form} teams={tl} /> : null}
              </div>
              <div>
                <div className="mb-1 flex items-center gap-1.5 font-bold">
                  <img src={b.badge} alt="" className="size-4" /> {b.abbr} form
                </div>
                {sb ? <FormPills form={sb.form} teams={tl} /> : null}
              </div>
            </div>
            {h.meetings.map((m) => (
              <MatchCard key={m.fixture.id} fixture={toFixtureLite(m.fixture)} teams={tl} showGameweek xgFor={m.fixture} />
            ))}
            {!h.meetings.length ? <p className="text-sm text-muted-foreground">No league meeting scheduled this season.</p> : null}
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Matches that defined it">
        <ol className="relative flex flex-col gap-3 border-l border-border/70 pl-4">
          {r.notableMatches.map((m, i) => (
            <li key={i} className="relative">
              <span className="absolute -left-[21px] top-1.5 size-2.5 rounded-full bg-pl-pink ring-4 ring-background" />
              <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{fmtDate(m.date, { day: "numeric", month: "long", year: "numeric" })}</span>
                <span>· {m.competition}</span>
              </div>
              <div className="text-sm font-bold">{m.score}</div>
              <p className="text-xs leading-snug text-foreground/80">{m.note}</p>
            </li>
          ))}
        </ol>
      </SectionCard>
    </div>
  );
}
