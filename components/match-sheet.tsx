import { SectionCard } from "@/components/section-card";
import { EventTimeline } from "@/components/event-timeline";
import { StatTooltip } from "@/components/tooltips/stat-tooltip";
import { hatch } from "@/components/match/stat-rows";
import type { MatchEvent, MatchSummary, TeamMatchStats } from "@/lib/data/types";
import type { TeamLite, TeamLiteMap } from "@/lib/lite";
import type { MatchColors } from "@/lib/colors";
import { cn } from "@/lib/utils";

const STAT_ROWS: { key: keyof TeamMatchStats; label: string; glossary: string; pct?: boolean }[] = [
  { key: "possession", label: "Possession", glossary: "possession", pct: true },
  { key: "shots", label: "Shots", glossary: "shots" },
  { key: "shotsOnTarget", label: "On target", glossary: "shotsOnTarget" },
  { key: "corners", label: "Corners", glossary: "corners" },
  { key: "fouls", label: "Fouls", glossary: "fouls" },
  { key: "offsides", label: "Offsides", glossary: "offsides" },
  { key: "saves", label: "Saves", glossary: "saves" },
  { key: "yellowCards", label: "Yellow cards", glossary: "yellowCards" },
  { key: "redCards", label: "Red cards", glossary: "redCards" },
];

/**
 * The basic ESPN box score. Shown only when the full statistics feed is unavailable (in-play before it fills,
 * or if ESPN's core API fails); otherwise the match centre's grouped stat cards replace it.
 */
export function BoxScoreCard({ summary, home, away, colors }: { summary: MatchSummary | null; home: TeamLite; away: TeamLite; colors: MatchColors }) {
  const stats = summary?.stats ?? null;
  const xg = summary?.shots?.xg ?? null;
  return (
    <SectionCard title="Team stats">
      {stats ? (
        <div className="flex flex-col gap-2.5">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center text-xs font-bold">
            <span className="inline-flex items-center gap-1.5">
              <img src={home.badge} alt="" className="size-5" /> {home.abbr}
            </span>
            <span />
            <span className="inline-flex items-center justify-end gap-1.5">
              {away.abbr} <img src={away.badge} alt="" className="size-5" />
            </span>
          </div>
          {xg ? (
            <Row
              label={
                <StatTooltip glossary="matchXg">{summary?.shots?.source === "opta" ? "xG" : "xG (est.)"}</StatTooltip>
              }
              a={xg.home}
              b={xg.away}
              fmt={(v) => v.toFixed(2)}
              colors={colors}
            />
          ) : null}
          {STAT_ROWS.map((r) => {
            const a = stats.home[r.key] as number | null;
            const b = stats.away[r.key] as number | null;
            if (a === null && b === null) return null;
            return <Row key={r.key} label={<StatTooltip glossary={r.glossary}>{r.label}</StatTooltip>} a={a ?? 0} b={b ?? 0} fmt={(v) => `${v}${r.pct ? "%" : ""}`} colors={colors} />;
          })}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Box-score statistics are published shortly after kick-off.</p>
      )}
    </SectionCard>
  );
}

function Row({ label, a, b, fmt, colors }: { label: React.ReactNode; a: number; b: number; fmt: (v: number) => string; colors: MatchColors }) {
  const total = a + b || 1;
  return (
    <div className="grid grid-cols-[2.75rem_1fr_2.75rem] items-center gap-2 text-xs">
      <span className="font-bold tabular">{fmt(a)}</span>
      <div className="flex flex-col gap-1">
        <div className="text-center text-[10px] text-muted-foreground">{label}</div>
        <div className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full">
          <div className="h-full rounded-l-full" style={{ width: `${(a / total) * 100}%`, background: colors.home }} />
          <div className="h-full flex-1 rounded-r-full" style={{ background: hatch(colors.away) }} />
        </div>
      </div>
      <span className="text-right font-bold tabular">{fmt(b)}</span>
    </div>
  );
}

export function TimelineCard({ events, homeId, teams, headline, className }: { events: MatchEvent[]; homeId: number; teams: TeamLiteMap; headline?: string | null; className?: string }) {
  return (
    <SectionCard title="Timeline" description={headline ?? undefined} className={className}>
      <EventTimeline events={events} homeId={homeId} teams={teams} />
    </SectionCard>
  );
}

export function LineupsCard({ summary, home, away, className }: { summary: MatchSummary; home: TeamLite; away: TeamLite; className?: string }) {
  if (!summary.lineups) return null;
  return (
    <SectionCard title="Line-ups" description={[summary.formations.home, summary.formations.away].filter(Boolean).join(" vs ")} className={className}>
      <div className="grid gap-4 sm:grid-cols-2">
        {(["home", "away"] as const).map((side) => {
          const t = side === "home" ? home : away;
          const list = summary.lineups![side];
          const starters = list.filter((p) => p.starter);
          const bench = list.filter((p) => !p.starter);
          return (
            <div key={side}>
              <div className="mb-2 flex items-center gap-2 text-sm font-bold">
                <img src={t.badge} alt="" className="size-5" /> {t.name}
                <span className="text-xs font-normal text-muted-foreground">{summary.formations[side]}</span>
              </div>
              <ul className="grid grid-cols-1 gap-1 text-xs">
                {starters.map((p, i) => (
                  <li key={`${p.espnId ?? p.name}-${i}`} className="flex items-center gap-2 rounded px-1.5 py-0.5 hover:bg-muted/40">
                    <span className="w-5 text-right font-mono text-muted-foreground tabular">{p.jersey ?? ""}</span>
                    <span className="w-8 text-[10px] font-semibold text-muted-foreground">{p.position ?? ""}</span>
                    <span className="font-medium">{p.name}</span>
                    {p.subbedOut ? <span className="ml-auto text-[10px] text-loss">off</span> : null}
                  </li>
                ))}
              </ul>
              {bench.length ? (
                <>
                  <div className="mt-2 mb-1 text-[10px] font-bold tracking-wide text-muted-foreground uppercase">Bench</div>
                  <ul className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                    {bench.map((p, i) => (
                      <li key={`${p.espnId ?? p.name}-b${i}`} className="flex items-center gap-2">
                        <span className="w-5 text-right font-mono tabular">{p.jersey ?? ""}</span>
                        <span className={cn(p.subbedIn && "font-semibold text-foreground")}>{p.name}</span>
                        {p.subbedIn ? <span className="text-[10px] text-win">on</span> : null}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}
