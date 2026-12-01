"use client";

import type { FormEntry } from "@/lib/data/types";
import type { TeamLiteMap } from "@/lib/lite";
import { RichTooltip } from "@/components/tooltips/stat-tooltip";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const COLOR: Record<FormEntry["result"], string> = {
  W: "bg-win text-black",
  D: "bg-draw/70 text-white",
  L: "bg-loss text-white",
};

export function FormPills({
  form,
  teams,
  size = "sm",
  className,
}: {
  form: FormEntry[];
  teams: TeamLiteMap;
  size?: "sm" | "md";
  className?: string;
}) {
  if (!form.length) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <div className={cn("flex items-center gap-1", className)}>
      {form.map((f) => {
        const opp = teams[f.opponentId];
        return (
          <RichTooltip
            key={f.fixtureId}
            content={
              <div className="flex items-center gap-2 py-0.5 text-xs">
                {opp ? <img src={opp.badge} alt="" width={18} height={18} className="size-[18px]" /> : null}
                <div>
                  <div className="font-semibold">
                    {f.home ? "vs" : "at"} {opp?.shortName ?? "?"} · {f.goalsFor}–{f.goalsAgainst}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    GW{f.gameweek ?? "?"} · {fmtDate(f.kickoff)} · {f.home ? "Home" : "Away"}
                  </div>
                </div>
              </div>
            }
          >
            <span
              className={cn(
                "inline-flex items-center justify-center rounded font-bold tabular",
                size === "sm" ? "size-5 text-[10px]" : "size-6 text-xs",
                COLOR[f.result],
              )}
            >
              {f.result}
            </span>
          </RichTooltip>
        );
      })}
    </div>
  );
}
