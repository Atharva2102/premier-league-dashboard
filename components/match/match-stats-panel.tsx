"use client";

import { useState } from "react";
import { SectionCard } from "@/components/section-card";
import { StatTooltip } from "@/components/tooltips/stat-tooltip";
import type { MatchAnalysis, TeamStatMap } from "@/lib/data/types";
import type { TeamLite } from "@/lib/lite";
import type { MatchColors } from "@/lib/colors";
import { cn } from "@/lib/utils";
import { AttackZones } from "./attack-zones";
import { BalancedColumns } from "./balanced-columns";
import { StatTableBody, statRows } from "./stat-rows";
import { ATTACK, DEFENCE, DISCIPLINE, DUELS, EXPECTED_GOALS, GOALKEEPING, PASSES, SHOTS, type StatDef, type StatGroup } from "./stat-groups";

type Period = "all" | 1 | 2;
type Pair = { home: TeamStatMap; away: TeamStatMap };

const TOP: StatGroup = {
  id: "top",
  title: "Top stats",
  rows: [
    { key: "expectedGoals", label: "Expected goals (xG)", format: "dec2", glossary: "matchXg" },
    { key: "totalShots", label: "Total shots", glossary: "shots" },
    { key: "shotsOnTarget", label: "Shots on target", glossary: "shotsOnTarget" },
    { key: "touchesInOppBox", label: "Touches in opposition box" },
    { key: "bigChanceCreated", label: "Big chances", glossary: "bigChance" },
    { key: "bigChanceMissed", label: "Big chances missed", glossary: "bigChance" },
    { key: "accuratePasses", label: "Accurate passes", pctOf: "totalPasses" },
    { key: "wonCorners", label: "Corners", glossary: "corners" },
  ] satisfies StatDef[],
};

/**
 * The full stats view, laid out like FotMob's: an All / 1st / 2nd switch, top stats with a possession bar, then every
 * group in two columns and the attacking zones. By half, only stats the play-by-play reproduces are shown.
 */
export function MatchStatsPanel({ stats, analysis, home, away, colors }: { stats: Pair; analysis: MatchAnalysis | null; home: TeamLite; away: TeamLite; colors: MatchColors }) {
  const [period, setPeriod] = useState<Period>("all");
  const periods = analysis?.periods ?? null;
  const shown: Pair = period === "all" || !periods ? stats : periods[period];
  const sides = { home, away, colors };
  const groups = (list: StatGroup[]) =>
    list.flatMap((g) => {
      const rows = statRows(g, shown);
      return rows.length
        ? [
            {
              key: g.id,
              node: (
                <SectionCard title={g.title} contentClassName="px-0">
                  <StatTableBody rows={rows} stats={shown} {...sides} />
                </SectionCard>
              ),
            },
          ]
        : [];
    });
  const hidden = period !== "all" ? [...TOP.rows, ...SHOTS.rows, ...PASSES.rows, ...DUELS.rows, ...DEFENCE.rows, ...ATTACK.rows].filter((d) => stats.home[d.key] !== undefined && shown.home[d.key] === undefined).length : 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-full bg-muted/60 p-0.5 ring-1 ring-border/60" role="group" aria-label="Period">
          {(["all", 1, 2] as const).map((p) => (
            <button
              key={p}
              type="button"
              disabled={p !== "all" && !periods}
              aria-pressed={period === p}
              onClick={() => setPeriod(p)}
              className={cn("rounded-full px-5 py-1.5 text-sm font-bold disabled:opacity-40", period === p ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
            >
              {p === "all" ? "All" : p === 1 ? "1st half" : "2nd half"}
            </button>
          ))}
        </div>
        {period !== "all" ? (
          <p className="text-sm text-muted-foreground">
            <StatTooltip glossary="periodStats" showIcon>
              Counted from the play-by-play
            </StatTooltip>
            {hidden ? ` · ${hidden} stats are only published for the whole match` : ""}
          </p>
        ) : null}
      </div>

      <SectionCard title={TOP.title}>
        <Possession value={shown.home.possessionPct} other={shown.away.possessionPct} estimated={period !== "all"} {...sides} />
        <div className="-mx-4 mt-3">
          <StatTableBody rows={statRows(TOP, shown)} stats={shown} {...sides} />
        </div>
      </SectionCard>

      <BalancedColumns
        items={groups([SHOTS, EXPECTED_GOALS, PASSES, ATTACK, DUELS, DEFENCE, GOALKEEPING, DISCIPLINE])}
        tail={
          analysis?.zones ? (
            <SectionCard
              title={
                <StatTooltip glossary="attackZones" showIcon>
                  Attacking zones
                </StatTooltip>
              }
              description="Whole match · share of each side's play in the opponent's half, by flank"
              contentClassName="my-auto"
            >
              <AttackZones zones={analysis.zones} {...sides} />
            </SectionCard>
          ) : undefined
        }
      />
    </div>
  );
}

function Possession({ value, other, estimated, home, away, colors }: { value: number | undefined; other: number | undefined; estimated: boolean; home: TeamLite; away: TeamLite; colors: MatchColors }) {
  if (value === undefined || other === undefined) return null;
  const h = Math.round(value);
  const a = Math.round(other);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="text-center text-sm font-semibold text-foreground/85">
        <StatTooltip glossary="possession">{estimated ? "Ball possession (estimated)" : "Ball possession"}</StatTooltip>
      </div>
      <div className="flex h-9 w-full gap-1 overflow-hidden rounded-full text-base font-extrabold text-white" role="img" aria-label={`Possession: ${home.abbr} ${h}%, ${away.abbr} ${a}%`}>
        <div className="flex items-center rounded-l-full px-3 [text-shadow:0_1px_2px_rgba(0,0,0,0.6)]" style={{ width: `${(h / (h + a)) * 100}%`, background: colors.home }}>
          {h}%
        </div>
        <div className="flex flex-1 items-center justify-end rounded-r-full px-3 [text-shadow:0_1px_2px_rgba(0,0,0,0.6)]" style={{ background: colors.away }}>
          {a}%
        </div>
      </div>
    </div>
  );
}
