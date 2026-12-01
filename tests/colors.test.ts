import { describe, expect, it } from "vitest";
import meta from "@/data/team-meta.json";
import { contrastRatio, matchColors, readableOn, separation } from "@/lib/colors";

const teams = (Array.isArray(meta) ? meta : Object.values(meta)) as { abbr: string; chart: string; secondary: string; primary: string }[];

describe("match colours", () => {
  // Thresholds match the dataviz validator (OKLab ΔE ×100): normal vision ≥ 15, simulated CVD ≥ 8, 3:1 contrast.
  it("keeps every home/away pairing distinguishable and readable in both themes", () => {
    const failures: string[] = [];
    for (const h of teams)
      for (const a of teams) {
        if (h === a) continue;
        const c = matchColors(h, a);
        for (const [mode, surface] of [["dark", "#150a1c"], ["light", "#ffffff"]] as const) {
          const pair = c[mode];
          const s = separation(pair.home, pair.away);
          if (s.normal < 15 || s.cvd < 8) failures.push(`${h.abbr}-${a.abbr} ${mode} ΔE ${s.normal.toFixed(1)} / CVD ${s.cvd.toFixed(1)}`);
          for (const col of [pair.home, pair.away]) if (contrastRatio(col, surface) < 3) failures.push(`${h.abbr}-${a.abbr} ${mode} ${col} contrast`);
        }
      }
    expect(failures).toEqual([]);
  });

  it("keeps a club's own colour when it already works", () => {
    const ars = teams.find((t) => t.abbr === "ARS")!;
    const che = teams.find((t) => t.abbr === "CHE")!;
    expect(matchColors(ars, che).dark).toEqual({ home: ars.chart.toLowerCase(), away: che.chart.toLowerCase() });
  });

  it("lightens a colour that would vanish on the dark cards, keeping its hue", () => {
    const navy = readableOn("#0057B8", "dark");
    expect(contrastRatio(navy, "#150a1c")).toBeGreaterThanOrEqual(3);
    expect(navy).not.toBe("#0057b8");
  });
});
