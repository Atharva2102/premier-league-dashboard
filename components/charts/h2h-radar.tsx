"use client";

import { ResponsiveRadar } from "@nivo/radar";
import { nivoTheme } from "./theme";
import { ChartTooltip } from "./chart-tooltip";

export type RadarMetric = { key: string; label: string; a: number; b: number; higherIsBetter: boolean; decimals: number };

/** Two-club radar. Each axis is normalised to the better of the two values so the shape reads at a glance. */
export function H2HRadar({
  metrics,
  a,
  b,
  height = 360,
}: {
  metrics: RadarMetric[];
  a: { id: string; name: string; color: string };
  b: { id: string; name: string; color: string };
  height?: number;
}) {
  const data = metrics.map((m) => {
    const max = Math.max(m.a, m.b, 0.0001);
    const min = Math.min(m.a, m.b);
    // For "lower is better" metrics invert so the stronger side is further out.
    const na = m.higherIsBetter ? m.a / max : min === 0 && m.a === 0 ? 1 : (min || 1) / (m.a || 1);
    const nb = m.higherIsBetter ? m.b / max : min === 0 && m.b === 0 ? 1 : (min || 1) / (m.b || 1);
    return { metric: m.label, [a.id]: Math.round(na * 100), [b.id]: Math.round(nb * 100), rawA: m.a, rawB: m.b, decimals: m.decimals };
  });
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveRadar
        data={data}
        keys={[a.id, b.id]}
        indexBy="metric"
        maxValue={100}
        theme={nivoTheme}
        colors={[a.color, b.color]}
        margin={{ top: 36, right: 70, bottom: 36, left: 70 }}
        curve="linearClosed"
        gridLevels={4}
        gridShape="circular"
        gridLabelOffset={14}
        fillOpacity={0.22}
        borderWidth={2}
        dotSize={6}
        dotColor={{ from: "color" }}
        dotBorderWidth={1}
        dotBorderColor="var(--card)"
        blendMode="normal"
        sliceTooltip={({ index }) => {
          const row = data.find((d) => d.metric === index);
          const fmt = (v: number) => (row?.decimals ? v.toFixed(row.decimals) : String(v));
          return (
            <ChartTooltip
              title={String(index)}
              rows={[
                { label: a.name, value: row ? fmt(row.rawA) : "—" },
                { label: b.name, value: row ? fmt(row.rawB) : "—" },
              ]}
            />
          );
        }}
      />
    </div>
  );
}
