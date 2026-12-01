import type { PartialTheme } from "@nivo/theming";

/** Shared Nivo theme bound to the app's CSS tokens so charts follow light/dark mode. */
export const nivoTheme: PartialTheme = {
  background: "transparent",
  text: { fontSize: 11, fill: "var(--muted-foreground)", fontFamily: "var(--font-geist-sans), ui-sans-serif, system-ui" },
  axis: {
    ticks: { line: { stroke: "var(--border)" }, text: { fill: "var(--muted-foreground)", fontSize: 10 } },
    legend: { text: { fill: "var(--muted-foreground)", fontSize: 11, fontWeight: 600 } },
    domain: { line: { stroke: "var(--border)" } },
  },
  grid: { line: { stroke: "color-mix(in oklab, var(--foreground) 9%, transparent)", strokeDasharray: "2 4" } },
  crosshair: { line: { stroke: "var(--foreground)", strokeOpacity: 0.35, strokeWidth: 1 } },
  tooltip: {
    container: {
      background: "transparent",
      color: "var(--popover-foreground)",
      fontSize: 12,
      borderRadius: 10,
      boxShadow: "none",
      padding: 0,
    },
  },
  labels: { text: { fill: "var(--foreground)", fontWeight: 600 } },
  legends: { text: { fill: "var(--muted-foreground)" } },
};
