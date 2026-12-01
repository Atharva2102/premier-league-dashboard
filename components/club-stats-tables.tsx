"use client";

import * as React from "react";
import Link from "next/link";
import { SectionCard } from "@/components/section-card";
import { StatBar } from "@/components/charts/stat-bar";
import { StatTooltip } from "@/components/tooltips/stat-tooltip";
import { ClubHoverCard } from "@/components/tooltips/club-hover-card";
import { SortToggle, nextSort, type SortDir } from "@/components/sort-toggle";
import type { ClubAggregate } from "@/lib/data/derive/leaders";
import type { StandingLite, TeamLiteMap } from "@/lib/lite";
import { cn } from "@/lib/utils";

const cmp = (a: number, b: number, dir: SortDir) => (dir === "desc" ? b - a : a - b);

/* ------------------------------------------------------------------ ranked bar cards */

/** One of the six "ranked 10" bar cards. `defaultDir` is the direction that shows the best clubs. */
export function ClubRankCard({
  label,
  glossary,
  defaultDir,
  decimals = 0,
  values,
  teams,
}: {
  label: string;
  glossary: string;
  defaultDir: SortDir;
  decimals?: number;
  values: { teamId: number; value: number }[];
  teams: TeamLiteMap;
}) {
  const [dir, setDir] = React.useState<SortDir>(defaultDir);
  const rows = [...values].sort((a, b) => cmp(a.value, b.value, dir)).slice(0, 10);
  return (
    <SectionCard
      title={<StatTooltip glossary={glossary}>{label}</StatTooltip>}
      description={dir === "desc" ? "Highest 10" : "Lowest 10"}
      action={<SortToggle dir={dir} onToggle={() => setDir((d) => (d === "desc" ? "asc" : "desc"))} label={label} />}
    >
      <StatBar
        rows={rows.map((a) => ({ id: teams[a.teamId]?.abbr ?? String(a.teamId), label: teams[a.teamId]?.name ?? "", value: a.value, color: teams[a.teamId]?.chart ?? "#e90052", badge: teams[a.teamId]?.badge }))}
        valueLabel={label}
        decimals={decimals}
        height={300}
      />
    </SectionCard>
  );
}

/* ------------------------------------------------------------------ sortable header cell */

function SortTh<K extends string>({
  col,
  sort,
  onSort,
  label,
  glossary,
  align = "right",
  defaultDir = "desc",
}: {
  col: K;
  sort: { key: K; dir: SortDir };
  onSort: (key: K, defaultDir: SortDir) => void;
  label: string;
  glossary?: string;
  align?: "left" | "right";
  defaultDir?: SortDir;
}) {
  const active = sort.key === col;
  return (
    <th className={cn("px-2 py-2", align === "right" ? "text-right" : "text-left")} aria-sort={active ? (sort.dir === "desc" ? "descending" : "ascending") : undefined}>
      <span className={cn("inline-flex items-center gap-0.5", align === "right" && "justify-end", active && "text-foreground")}>
        {glossary ? <StatTooltip glossary={glossary}>{label}</StatTooltip> : label}
        <SortToggle dir={active ? sort.dir : defaultDir} active={active} onToggle={() => onSort(col, defaultDir)} label={label} />
      </span>
    </th>
  );
}

/* ------------------------------------------------------------------ season club statistics */

type ClubCol = "rank" | "played" | "goals" | "xG" | "conceded" | "xGA" | "cleanSheets" | "failedToScore" | "homeGoals" | "awayGoals" | "yellowCards" | "redCards" | "tackles" | "cbi" | "saves" | "squadValue";

const CLUB_COLS: { key: Exclude<ClubCol, "rank">; label: string; glossary?: string; fmt?: (a: ClubAggregate) => string; strong?: boolean; muted?: boolean }[] = [
  { key: "played", label: "P" },
  { key: "goals", label: "GF", glossary: "goals", strong: true },
  { key: "xG", label: "xG", glossary: "xG", muted: true, fmt: (a) => a.xG.toFixed(1) },
  { key: "conceded", label: "GA", glossary: "goalsConceded", strong: true },
  { key: "xGA", label: "xGC", glossary: "xGC", muted: true, fmt: (a) => a.xGA.toFixed(1) },
  { key: "cleanSheets", label: "CS", glossary: "cleanSheets" },
  { key: "failedToScore", label: "FTS" },
  { key: "homeGoals", label: "Home G" },
  { key: "awayGoals", label: "Away G" },
  { key: "yellowCards", label: "YC", glossary: "yellowCards" },
  { key: "redCards", label: "RC", glossary: "redCards" },
  { key: "tackles", label: "TKL", glossary: "tackles" },
  { key: "cbi", label: "CBI", glossary: "cbi" },
  { key: "saves", label: "SV", glossary: "saves" },
  { key: "squadValue", label: "Value", glossary: "price", fmt: (a) => `£${a.squadValue.toFixed(1)}m` },
];

export function ClubStatsTable({ rows, teams }: { rows: { agg: ClubAggregate; standing: StandingLite | null }[]; teams: TeamLiteMap }) {
  const [sort, setSort] = React.useState<{ key: ClubCol; dir: SortDir }>({ key: "rank", dir: "asc" });
  const onSort = (key: ClubCol, d: SortDir) => setSort((s) => nextSort(s, key, d));
  const val = (r: (typeof rows)[number]) => (sort.key === "rank" ? (r.standing?.rank ?? 99) : Number(r.agg[sort.key]));
  const sorted = [...rows].sort((a, b) => cmp(val(a), val(b), sort.dir) || (a.standing?.rank ?? 99) - (b.standing?.rank ?? 99));
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
            <SortTh col="rank" sort={sort} onSort={onSort} label="Club" align="left" defaultDir="asc" />
            {CLUB_COLS.map((c) => (
              <SortTh key={c.key} col={c.key} sort={sort} onSort={onSort} label={c.label} glossary={c.glossary} />
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map(({ agg: a, standing: s }) => {
            const t = teams[a.teamId];
            return (
              <tr key={a.teamId} className="border-t border-border/60 hover:bg-muted/40">
                <td className="px-2 py-1.5">
                  <span className="inline-flex items-center gap-2">
                    <span className="w-4 text-right text-muted-foreground tabular">{s?.rank}</span>
                    {t ? <img src={t.badge} alt="" className="size-5" /> : null}
                    {t ? (
                      <ClubHoverCard team={t} teams={teams} standing={s}>
                        {t.shortName}
                      </ClubHoverCard>
                    ) : null}
                  </span>
                </td>
                {CLUB_COLS.map((c) => (
                  <td key={c.key} className={cn("px-2 py-1.5 text-right tabular", c.strong && "font-bold", c.muted && "text-muted-foreground", sort.key === c.key && "bg-muted/30")}>
                    {c.fmt ? c.fmt(a) : String(a[c.key])}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ ESPN match stats */

export type MatchStatRow = { teamId: number; matches: number; possession: number; shots: number; onTarget: number; corners: number; fouls: number };
type MatchCol = "club" | keyof Omit<MatchStatRow, "teamId">;

const MATCH_COLS: { key: Exclude<MatchCol, "club">; label: string; glossary?: string; strong?: boolean; avg: boolean }[] = [
  { key: "matches", label: "M", avg: false },
  { key: "possession", label: "Poss %", glossary: "possession", strong: true, avg: true },
  { key: "shots", label: "Shots", glossary: "shots", avg: true },
  { key: "onTarget", label: "On target", glossary: "shotsOnTarget", avg: true },
  { key: "corners", label: "Corners", glossary: "corners", avg: true },
  { key: "fouls", label: "Fouls", glossary: "fouls", avg: true },
];

/** Rows hold season totals; the table shows (and sorts by) per-match averages. */
export function MatchStatsTable({ rows, teams }: { rows: MatchStatRow[]; teams: TeamLiteMap }) {
  const [sort, setSort] = React.useState<{ key: MatchCol; dir: SortDir }>({ key: "possession", dir: "desc" });
  const onSort = (key: MatchCol, d: SortDir) => setSort((s) => nextSort(s, key, d));
  const cell = (r: MatchStatRow, k: Exclude<MatchCol, "club">) => (MATCH_COLS.find((c) => c.key === k)?.avg ? r[k] / r.matches : r[k]);
  const byName = (a: MatchStatRow, b: MatchStatRow) => (teams[a.teamId]?.shortName ?? "").localeCompare(teams[b.teamId]?.shortName ?? "");
  const sorted = [...rows].sort((a, b) => {
    if (sort.key === "club") return sort.dir === "asc" ? byName(a, b) : byName(b, a);
    return cmp(cell(a, sort.key), cell(b, sort.key), sort.dir) || byName(a, b);
  });
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
            <SortTh col="club" sort={sort} onSort={onSort} label="Club" align="left" defaultDir="asc" />
            {MATCH_COLS.map((c) => (
              <SortTh key={c.key} col={c.key} sort={sort} onSort={onSort} label={c.label} glossary={c.glossary} />
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((b) => {
            const t = teams[b.teamId];
            return (
              <tr key={b.teamId} className="border-t border-border/60 hover:bg-muted/40">
                <td className="px-2 py-1.5">
                  <Link href={t ? `/clubs/${t.slug}` : "#"} className="inline-flex items-center gap-2 font-semibold hover:underline">
                    {t ? <img src={t.badge} alt="" className="size-5" /> : null}
                    {t?.shortName}
                  </Link>
                </td>
                {MATCH_COLS.map((c) => (
                  <td key={c.key} className={cn("px-2 py-1.5 text-right tabular", c.strong && "font-bold", sort.key === c.key && "bg-muted/30")}>
                    {c.avg ? cell(b, c.key).toFixed(1) : b[c.key]}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
