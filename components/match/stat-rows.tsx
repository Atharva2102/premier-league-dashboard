import { SectionCard } from "@/components/section-card";
import { StatTooltip } from "@/components/tooltips/stat-tooltip";
import type { TeamStatMap } from "@/lib/data/types";
import type { TeamLite } from "@/lib/lite";
import type { MatchColors } from "@/lib/colors";
import { cn } from "@/lib/utils";
import { formatStat, type StatDef, type StatGroup } from "./stat-groups";

type Sides = { home: TeamLite; away: TeamLite; colors: MatchColors };

/** Away share is hatched, home solid, so the two halves differ by texture as well as colour. */
export const hatch = (color: string) => `repeating-linear-gradient(135deg, ${color} 0 2px, transparent 2px 5px)`;

function Label({ def }: { def: StatDef }) {
  return def.glossary ? <StatTooltip glossary={def.glossary}>{def.label}</StatTooltip> : <>{def.label}</>;
}

function Value({ v, align }: { v: { value: string; pct: string | null }; align: "left" | "right" }) {
  return (
    <span className={cn("inline-flex items-baseline gap-1 tabular", align === "right" && "flex-row-reverse")}>
      <span>{v.value}</span>
      {v.pct ? <span className="text-xs font-normal text-muted-foreground">({v.pct})</span> : null}
    </span>
  );
}

/** ESPN's "Team stats" card: big numbers either side, label in the middle, split bar underneath. */
export function SummaryStats({ rows, stats, home, away, colors }: Sides & { rows: StatDef[]; stats: { home: TeamStatMap; away: TeamStatMap } }) {
  return (
    <SectionCard title="Team stats">
      <div className="mb-1 grid grid-cols-2 items-center text-sm font-bold">
        <span className="inline-flex items-center gap-1.5">
          <img src={home.badge} alt="" className="size-6" />
          <span className="size-2.5 rounded-sm" style={{ background: colors.home }} /> {home.abbr}
        </span>
        <span className="inline-flex items-center justify-end gap-1.5">
          {away.abbr} <span className="size-2.5 rounded-sm" style={{ background: hatch(colors.away) }} />
          <img src={away.badge} alt="" className="size-6" />
        </span>
      </div>
      <div className="flex flex-col divide-y divide-border/50">
        {rows.map((def) => {
          const h = formatStat(def, stats.home);
          const a = formatStat(def, stats.away);
          if (!h || !a) return null;
          const hv = stats.home[def.key];
          const av = stats.away[def.key];
          const share = hv + av > 0 ? (hv / (hv + av)) * 100 : 50;
          return (
            <div key={def.key} className="py-2.5">
              <div className="grid grid-cols-[auto_1fr_auto] items-baseline gap-2">
                <span className="text-2xl leading-none font-extrabold">
                  <Value v={h} align="left" />
                </span>
                <span className="text-center text-sm font-semibold text-foreground/85">
                  <Label def={def} />
                </span>
                <span className="text-right text-2xl leading-none font-extrabold">
                  <Value v={a} align="right" />
                </span>
              </div>
              <div className="mt-2.5 flex h-2 w-full gap-0.5 overflow-hidden rounded-full" role="img" aria-label={`${def.label}: ${home.abbr} ${h.value}, ${away.abbr} ${a.value}`}>
                <div className="h-full rounded-l-full" style={{ width: `${share}%`, background: colors.home }} />
                <div className="h-full flex-1 rounded-r-full" style={{ background: hatch(colors.away) }} />
              </div>
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}

/** ESPN's grouped stat tables: value | label | value, with a club-colour edge on the side that is higher. */
export function StatTable({ group, stats, home, away, colors, className }: Sides & { group: StatGroup; stats: { home: TeamStatMap; away: TeamStatMap }; className?: string }) {
  const rows = statRows(group, stats);
  if (!rows.length) return null;
  return (
    <SectionCard title={group.title} className={className} contentClassName="px-0">
      <StatTableBody rows={rows} stats={stats} home={home} away={away} colors={colors} />
    </SectionCard>
  );
}

type Formatted = { value: string; pct: string | null };
export type StatRow = { def: StatDef; h: Formatted; a: Formatted };

export function statRows(group: StatGroup, stats: { home: TeamStatMap; away: TeamStatMap }): StatRow[] {
  return group.rows.flatMap((def) => {
    const h = formatStat(def, stats.home);
    const a = formatStat(def, stats.away);
    return h && a ? [{ def, h, a }] : [];
  });
}

export function StatTableBody({ rows, stats, home, away, colors }: Sides & { rows: StatRow[]; stats: { home: TeamStatMap; away: TeamStatMap } }) {
  return (
    <table className="w-full text-[15px]">
      <thead>
        <tr className="border-b border-border/60 text-xs font-bold text-muted-foreground">
          <th scope="col" className="px-4 pb-1.5 text-left">
            {home.abbr}
          </th>
          <th scope="col" className="sr-only">
            Statistic
          </th>
          <th scope="col" className="px-4 pb-1.5 text-right">
            {away.abbr}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ def, h, a }) => {
          const hv = stats.home[def.key];
          const av = stats.away[def.key];
          // PPDA: fewer opponent passes per action = more pressing, so the lower value leads.
          const lowerLeads = def.key === "ppda";
          const homeLeads = lowerLeads ? hv < av : hv > av;
          const awayLeads = lowerLeads ? av < hv : av > hv;
          return (
            <tr key={def.key} className="border-b border-border/40 last:border-0 odd:bg-muted/20">
              <td className="relative py-2.5 pr-2 pl-4 font-bold">
                {homeLeads ? <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r" style={{ background: colors.home }} /> : null}
                <Value v={h} align="left" />
              </td>
              <th scope="row" className="py-2.5 text-center text-[15px] font-medium text-foreground/90">
                <Label def={def} />
              </th>
              <td className="relative py-2.5 pr-4 pl-2 text-right font-bold">
                {awayLeads ? <span className="absolute inset-y-1.5 right-0 w-[3px] rounded-l" style={{ background: colors.away }} /> : null}
                <Value v={a} align="right" />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
