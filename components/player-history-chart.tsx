"use client";

import { ResponsiveBar } from "@nivo/bar";
import { nivoTheme } from "@/components/charts/theme";
import { ChartTooltip } from "@/components/charts/chart-tooltip";
import type { TeamLiteMap } from "@/lib/lite";

export type HistoryPoint = {
  gw: number;
  points: number;
  minutes: number;
  goals: number;
  assists: number;
  xG: number;
  xA: number;
  bonus: number;
  opponentId: number;
  home: boolean;
  scoreFor: number | null;
  scoreAgainst: number | null;
};

/** Per-gameweek FPL points as bars with goals/assists called out in the tooltip. */
export function PlayerHistoryChart({ history, teams, color }: { history: HistoryPoint[]; teams: TeamLiteMap; color: string }) {
  if (!history.length) return <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">No appearances yet this season.</div>;
  // Nivo only accepts string | number cells, so the bar data is a thin projection and the full point is looked up by key.
  const byKey = new Map(history.map((h, i) => [`${h.gw}-${i}`, h]));
  const data = history.map((h, i) => ({ key: `${h.gw}-${i}`, label: `GW${h.gw}`, points: h.points, minutes: h.minutes }));
  return (
    <div style={{ height: 240 }}>
      <ResponsiveBar
        data={data}
        keys={["points"]}
        indexBy="key"
        theme={nivoTheme}
        colors={(d) => (Number(d.data.minutes) === 0 ? "var(--muted)" : color)}
        margin={{ top: 8, right: 8, bottom: 28, left: 32 }}
        padding={0.3}
        borderRadius={3}
        enableGridX={false}
        axisBottom={{ tickSize: 0, tickPadding: 6, format: (v) => String(v).split("-")[0] }}
        axisLeft={{ tickSize: 0, tickPadding: 6, legend: "FPL pts", legendPosition: "middle", legendOffset: -26 }}
        enableLabel={false}
        tooltip={({ indexValue }) => {
          const h = byKey.get(String(indexValue));
          if (!h) return null;
          const opp = teams[h.opponentId];
          return (
            <ChartTooltip
              title={`${h.home ? "vs" : "at"} ${opp?.shortName ?? "?"}${h.scoreFor !== null ? ` · ${h.scoreFor}–${h.scoreAgainst}` : ""}`}
              subtitle={`Gameweek ${h.gw}`}
              badge={opp?.badge}
              rows={[
                { label: "FPL points", value: h.points },
                { label: "Minutes", value: h.minutes },
                { label: "Goals / assists", value: `${h.goals} / ${h.assists}` },
                { label: "xG / xA", value: `${h.xG.toFixed(2)} / ${h.xA.toFixed(2)}` },
                { label: "Bonus", value: h.bonus },
              ]}
            />
          );
        }}
      />
    </div>
  );
}
