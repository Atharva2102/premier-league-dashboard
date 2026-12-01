"use client";

import * as React from "react";
import { ResponsiveLine } from "@nivo/line";
import { nivoTheme } from "./theme";
import { ChartTooltip } from "./chart-tooltip";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export type LineSeries = {
  id: string; // abbr
  name: string;
  color: string;
  badge: string;
  values: number[]; // cumulative points after each gameweek
};

/** F1 "Points Evolution": cumulative points per club across the season. */
export function PointsLine({ series, height = 360, defaultTop = 6 }: { series: LineSeries[]; height?: number; defaultTop?: number }) {
  const [scope, setScope] = React.useState<"top" | "all">("top");
  const ranked = React.useMemo(() => [...series].sort((a, b) => (b.values.at(-1) ?? 0) - (a.values.at(-1) ?? 0)), [series]);
  const shown = scope === "top" ? ranked.slice(0, defaultTop) : ranked;
  const data = shown.map((s) => ({ id: s.id, color: s.color, data: s.values.map((y, i) => ({ x: i + 1, y })) })).reverse();
  const meta = Object.fromEntries(series.map((s) => [s.id, s]));
  const gameweeks = series[0]?.values.length ?? 0;
  if (!gameweeks) return <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">No gameweeks played yet.</div>;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
          {shown.map((s) => (
            <span key={s.id} className="inline-flex items-center gap-1 font-semibold">
              <span className="size-2 rounded-full" style={{ background: s.color }} />
              {s.id}
            </span>
          ))}
        </div>
        <ToggleGroup
          value={[scope]}
          onValueChange={(v) => {
            const next = v[0] as "top" | "all" | undefined;
            if (next) setScope(next);
          }}
          size="sm"
          variant="outline"
        >
          <ToggleGroupItem value="top" aria-label={`Top ${defaultTop}`} className="px-2 text-xs">
            Top {defaultTop}
          </ToggleGroupItem>
          <ToggleGroupItem value="all" aria-label="All clubs" className="px-2 text-xs">
            All
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div style={{ height }} className="w-full">
        <ResponsiveLine
          data={data}
          theme={nivoTheme}
          colors={(serie) => (serie as { color: string }).color}
          margin={{ top: 12, right: 20, bottom: 36, left: 36 }}
          xScale={{ type: "point" }}
          yScale={{ type: "linear", min: 0, max: "auto", nice: true }}
          curve="monotoneX"
          lineWidth={scope === "all" ? 1.5 : 2.5}
          enablePoints={scope !== "all"}
          pointSize={5}
          pointColor={{ from: "serieColor" }}
          pointBorderWidth={2}
          pointBorderColor="var(--card)"
          enableGridX={false}
          axisBottom={{ tickSize: 0, tickPadding: 8, legend: "Gameweek", legendPosition: "middle", legendOffset: 30 }}
          axisLeft={{ tickSize: 0, tickPadding: 8, legend: "Points", legendPosition: "middle", legendOffset: -30 }}
          useMesh
          enableSlices={false}
          tooltip={({ point }) => {
            const m = meta[String(point.seriesId)];
            const gw = Number(point.data.x);
            const prev = gw > 1 ? (m?.values[gw - 2] ?? 0) : 0;
            const now = Number(point.data.y);
            return (
              <ChartTooltip
                title={m?.name ?? String(point.seriesId)}
                subtitle={`After Gameweek ${gw}`}
                badge={m?.badge}
                color={point.color}
                rows={[
                  { label: "Points", value: now },
                  { label: "This gameweek", value: `+${now - prev}` },
                ]}
              />
            );
          }}
        />
      </div>
    </div>
  );
}
