"use client";

import * as React from "react";
import { ResponsiveBump } from "@nivo/bump";
import { nivoTheme } from "./theme";
import { ChartTooltip } from "./chart-tooltip";
import { ordinal } from "@/lib/format";

export type BumpSeries = {
  id: string; // abbr
  name: string;
  color: string;
  badge: string;
  ranks: number[]; // rank after each gameweek, index 0 = GW1
  points: number[];
};

type Datum = { x: number; y: number };
type Extra = { color: string; name: string; badge: string; points: number[] };

/** F1 "Ranking Evolution" look: one line per club, position 1 at the top, club code at the end of each line. */
export function PositionBump({ series, height = 520 }: { series: BumpSeries[]; height?: number }) {
  const data = React.useMemo(
    () =>
      series.map((s) => ({
        id: s.id,
        color: s.color,
        name: s.name,
        badge: s.badge,
        points: s.points,
        data: s.ranks.map((y, i) => ({ x: i + 1, y })),
      })),
    [series],
  );
  const gameweeks = series[0]?.ranks.length ?? 0;
  if (!gameweeks) return <Empty />;
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveBump<Datum, Extra>
        data={data}
        theme={nivoTheme}
        colors={(serie) => serie.color}
        margin={{ top: 12, right: 56, bottom: 36, left: 36 }}
        lineWidth={2.5}
        activeLineWidth={4}
        inactiveLineWidth={1.5}
        inactiveOpacity={0.12}
        pointSize={5}
        activePointSize={9}
        inactivePointSize={0}
        pointColor={{ from: "serie.color" }}
        pointBorderWidth={2}
        pointBorderColor={{ from: "serie.color", modifiers: [["darker", 0.6]] }}
        startLabel={false}
        endLabel={(serie) => serie.id}
        endLabelPadding={10}
        endLabelTextColor={{ from: "serie.color" }}
        axisTop={null}
        axisRight={null}
        axisBottom={{
          tickSize: 0,
          tickPadding: 8,
          legend: "Gameweek",
          legendPosition: "middle",
          legendOffset: 30,
          format: (v) => `${v}`,
        }}
        axisLeft={{ tickSize: 0, tickPadding: 8, format: (v) => `${v}` }}
        xOuterPadding={0.2}
        interpolation="smooth"
        pointTooltip={({ point }) => {
          const gw = point.data.x;
          const pts = point.serie.data.points[gw - 1];
          return (
            <ChartTooltip
              title={point.serie.data.name}
              subtitle={`After Gameweek ${gw}`}
              badge={point.serie.data.badge}
              rows={[
                { label: "Position", value: ordinal(point.data.y) },
                { label: "Points", value: pts ?? "—" },
              ]}
            />
          );
        }}
      />
    </div>
  );
}

function Empty() {
  return <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">No gameweeks played yet.</div>;
}
