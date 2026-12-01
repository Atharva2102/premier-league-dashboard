"use client";

import * as React from "react";
import { ChevronDown, ChevronUp, Minus } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormPills } from "@/components/form-pills";
import { ClubHoverCard } from "@/components/tooltips/club-hover-card";
import { RichTooltip, StatTooltip } from "@/components/tooltips/stat-tooltip";
import type { StandingRow } from "@/lib/data/types";
import { ZONE_COLOR, ZONE_LABEL, zoneFor, type TeamLiteMap } from "@/lib/lite";
import { cn } from "@/lib/utils";

type Scope = "overall" | "home" | "away";

function Evo({ change }: { change: number }) {
  if (change > 0)
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-win">
        <ChevronUp className="size-3.5" />
        {change}
      </span>
    );
  if (change < 0)
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-loss">
        <ChevronDown className="size-3.5" />
        {Math.abs(change)}
      </span>
    );
  return <Minus className="inline size-3.5 text-muted-foreground/60" />;
}

/** Full league table with zones, form pills, rank movement and home/away scopes. */
export function StandingsTable({ rows, teams, compact = false, limit }: { rows: StandingRow[]; teams: TeamLiteMap; compact?: boolean; limit?: number }) {
  const [scope, setScope] = React.useState<Scope>("overall");
  const view = React.useMemo(() => {
    if (scope === "overall") return rows;
    const list = rows.map((r) => {
      const s = r[scope];
      return { ...r, played: s.played, won: s.won, drawn: s.drawn, lost: s.lost, gf: s.gf, ga: s.ga, gd: s.gf - s.ga, points: s.points };
    });
    list.sort((a, b) => b.points - a.points || b.gd - a.gd || b.gf - a.gf);
    return list.map((r, i) => ({ ...r, rank: i + 1 }));
  }, [rows, scope]);
  const shown = limit ? view.slice(0, limit) : view;
  return (
    <div className="flex flex-col gap-3">
      {!compact ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Tabs value={scope} onValueChange={(v) => setScope(v as Scope)}>
            <TabsList>
              <TabsTrigger value="overall">Overall</TabsTrigger>
              <TabsTrigger value="home">Home</TabsTrigger>
              <TabsTrigger value="away">Away</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
            {(["ucl", "uel", "uecl", "rel"] as const).map((z) => (
              <span key={z} className="inline-flex items-center gap-1.5">
                <span className="h-3 w-1 rounded-sm" style={{ background: ZONE_COLOR[z] }} /> {ZONE_LABEL[z]}
              </span>
            ))}
          </div>
        </div>
      ) : null}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
              <th className="w-10 py-2 pr-2 text-left">Pos</th>
              <th className="py-2 text-left">Club</th>
              <th className="px-2 py-2 text-right">P</th>
              {!compact ? (
                <>
                  <th className="px-2 py-2 text-right">W</th>
                  <th className="px-2 py-2 text-right">D</th>
                  <th className="px-2 py-2 text-right">L</th>
                  <th className="px-2 py-2 text-right">GF</th>
                  <th className="px-2 py-2 text-right">GA</th>
                </>
              ) : null}
              <th className="px-2 py-2 text-right">
                <StatTooltip glossary="goalDifference">GD</StatTooltip>
              </th>
              <th className="px-2 py-2 text-right">
                <StatTooltip glossary="ppg">Pts</StatTooltip>
              </th>
              {!compact ? <th className="hidden px-2 py-2 text-left md:table-cell">Form</th> : null}
              <th className="px-2 py-2 text-right">Evo.</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const t = teams[r.teamId];
              const zone = zoneFor(r.rank);
              return (
                <tr key={r.teamId} className="border-t border-border/60 transition-colors hover:bg-muted/40">
                  <td className="py-2 pr-2">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-5 w-1 rounded-sm" style={{ background: ZONE_COLOR[zone] }} />
                      <span className="w-5 text-right font-bold tabular">{r.rank}</span>
                    </span>
                  </td>
                  <td className="py-2">
                    {t ? (
                      <span className="inline-flex items-center gap-2">
                        <img src={t.badge} alt="" className="size-6 shrink-0" loading="lazy" />
                        <ClubHoverCard team={t} teams={teams} standing={r}>
                          <span className="hidden sm:inline">{t.name}</span>
                          <span className="sm:hidden">{t.abbr}</span>
                        </ClubHoverCard>
                      </span>
                    ) : (
                      r.teamId
                    )}
                  </td>
                  <td className="px-2 py-2 text-right tabular">{r.played}</td>
                  {!compact ? (
                    <>
                      <td className="px-2 py-2 text-right tabular">{r.won}</td>
                      <td className="px-2 py-2 text-right tabular">{r.drawn}</td>
                      <td className="px-2 py-2 text-right tabular">{r.lost}</td>
                      <td className="px-2 py-2 text-right tabular">{r.gf}</td>
                      <td className="px-2 py-2 text-right tabular">{r.ga}</td>
                    </>
                  ) : null}
                  <td className="px-2 py-2 text-right tabular">
                    <RichTooltip
                      content={
                        <div className="text-xs">
                          <div className="font-semibold">Goal difference breakdown</div>
                          <div className="text-[10px] text-muted-foreground">
                            Home {r.home.gf}–{r.home.ga} · Away {r.away.gf}–{r.away.ga}
                          </div>
                        </div>
                      }
                    >
                      <span className={cn(r.gd > 0 && "text-win", r.gd < 0 && "text-loss")}>
                        {r.gd > 0 ? "+" : ""}
                        {r.gd}
                      </span>
                    </RichTooltip>
                  </td>
                  <td className="px-2 py-2 text-right font-extrabold tabular">
                    <RichTooltip
                      content={
                        <div className="text-xs">
                          <div className="font-semibold">{r.points} points</div>
                          <div className="text-[10px] text-muted-foreground">
                            {r.ppg.toFixed(2)} per game · Home {r.home.points} · Away {r.away.points}
                          </div>
                        </div>
                      }
                    >
                      <span>{r.points}</span>
                    </RichTooltip>
                  </td>
                  {!compact ? (
                    <td className="hidden px-2 py-2 md:table-cell">
                      <FormPills form={r.form} teams={teams} />
                    </td>
                  ) : null}
                  <td className="px-2 py-2 text-right">
                    <RichTooltip content={<span className="text-xs">Position change since the previous gameweek</span>}>
                      <Evo change={scope === "overall" ? r.rankChange : 0} />
                    </RichTooltip>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
