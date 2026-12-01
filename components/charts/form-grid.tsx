"use client";

import Link from "next/link";
import { RichTooltip } from "@/components/tooltips/stat-tooltip";
import type { TeamLiteMap } from "@/lib/lite";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export type FormCell = {
  gameweek: number;
  result: "W" | "D" | "L" | null;
  goalsFor: number | null;
  goalsAgainst: number | null;
  opponentId: number | null;
  home: boolean | null;
  kickoff: string | null;
};

export type FormRow = { teamId: number; rank: number; cells: FormCell[]; pointsLast5: number };

const CELL: Record<"W" | "D" | "L", string> = {
  W: "bg-win text-black",
  D: "bg-draw/60 text-white",
  L: "bg-loss text-white",
};

/** Club × gameweek results heatmap with per-cell tooltips. */
export function FormGrid({ rows, teams, gameweeks }: { rows: FormRow[]; teams: TeamLiteMap; gameweeks: number }) {
  const gws = Array.from({ length: gameweeks }, (_, i) => i + 1);
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[640px]">
        <div
          className="grid items-center gap-y-1 text-xs"
          style={{ gridTemplateColumns: `minmax(150px, 1.4fr) repeat(${gameweeks}, minmax(24px, 1fr)) 52px` }}
        >
          <div className="sticky left-0 z-10 bg-card/95 pb-1 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">Club</div>
          {gws.map((g) => (
            <div key={g} className="pb-1 text-center text-[10px] font-semibold text-muted-foreground">
              {g}
            </div>
          ))}
          <div className="pb-1 text-right text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">Last 5</div>
          {rows.map((r) => {
            const t = teams[r.teamId];
            return (
              <Row key={r.teamId} row={r} team={t} teams={teams} />
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Row({ row, team, teams }: { row: FormRow; team: TeamLiteMap[number] | undefined; teams: TeamLiteMap }) {
  return (
    <>
      <div className="sticky left-0 z-10 flex items-center gap-2 bg-card/95 pr-2">
        <span className="w-4 text-right text-[10px] text-muted-foreground tabular">{row.rank}</span>
        {team ? <img src={team.badge} alt="" className="size-4" /> : null}
        <Link href={team ? `/clubs/${team.slug}` : "#"} className="truncate font-medium hover:underline">
          {team?.shortName ?? row.teamId}
        </Link>
      </div>
      {row.cells.map((c) => {
        const opp = c.opponentId !== null ? teams[c.opponentId] : undefined;
        return (
          <div key={c.gameweek} className="flex justify-center">
            {c.result ? (
              <RichTooltip
                content={
                  <div className="flex items-center gap-2 py-0.5 text-xs">
                    {opp ? <img src={opp.badge} alt="" className="size-[18px]" /> : null}
                    <div>
                      <div className="font-semibold">
                        {c.home ? "vs" : "at"} {opp?.shortName ?? "?"} · {c.goalsFor}–{c.goalsAgainst}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        GW{c.gameweek} · {fmtDate(c.kickoff)}
                      </div>
                    </div>
                  </div>
                }
              >
                <span className={cn("flex size-6 items-center justify-center rounded text-[10px] font-bold", CELL[c.result])}>{c.result}</span>
              </RichTooltip>
            ) : (
              <span className="size-6 rounded bg-muted/40" title={`GW${c.gameweek}: no match`} />
            )}
          </div>
        );
      })}
      <div className="text-right font-bold tabular">
        {row.pointsLast5}
        <span className="text-[10px] font-normal text-muted-foreground">/15</span>
      </div>
    </>
  );
}
