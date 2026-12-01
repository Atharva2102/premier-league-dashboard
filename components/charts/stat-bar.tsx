"use client";

import { ResponsiveBar } from "@nivo/bar";
import { nivoTheme } from "./theme";
import { ChartTooltip } from "./chart-tooltip";

export type BarRow = { id: string; label: string; value: number; color: string; badge?: string; subtitle?: string };

/** Horizontal ranked bars (club or player leaderboards). Highest value at the top. */
export function StatBar({ rows, height, valueLabel = "Value", decimals = 0 }: { rows: BarRow[]; height?: number; valueLabel?: string; decimals?: number }) {
  const data = [...rows].reverse().map((r) => ({ ...r }));
  const h = height ?? Math.max(160, rows.length * 26 + 40);
  const meta = Object.fromEntries(rows.map((r) => [r.id, r]));
  return (
    <div style={{ height: h }} className="w-full">
      <ResponsiveBar
        data={data}
        keys={["value"]}
        indexBy="id"
        layout="horizontal"
        theme={nivoTheme}
        colors={(d) => (d.data as BarRow).color}
        margin={{ top: 4, right: 44, bottom: 4, left: 56 }}
        padding={0.28}
        borderRadius={4}
        enableGridY={false}
        enableGridX={false}
        axisBottom={null}
        axisLeft={{ tickSize: 0, tickPadding: 8, format: (v) => String(v) }}
        labelSkipWidth={28}
        label={(d) => (decimals ? Number(d.value).toFixed(decimals) : String(d.value))}
        labelTextColor="#0d0612"
        valueFormat={(v) => (decimals ? v.toFixed(decimals) : String(v))}
        tooltip={({ indexValue, value, color }) => {
          const m = meta[String(indexValue)];
          return (
            <ChartTooltip
              title={m?.label ?? String(indexValue)}
              subtitle={m?.subtitle}
              badge={m?.badge}
              color={color}
              rows={[{ label: valueLabel, value: decimals ? Number(value).toFixed(decimals) : value }]}
            />
          );
        }}
        animate
        motionConfig="gentle"
      />
    </div>
  );
}
