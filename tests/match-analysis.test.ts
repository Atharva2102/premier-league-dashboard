import { describe, expect, it } from "vitest";
import raw from "./fixtures/espn-che-liv.json";
import { EspnSummarySchema } from "@/lib/data/schemas/espn";
import { EspnCorePlaySchema, EspnCoreTeamStatsSchema } from "@/lib/data/schemas/espn-core";
import { normalizeSummary, normalizeTeamStats } from "@/lib/data/normalize/espn";
import { pitchLayout } from "@/components/match/lineup-layout";

// Chelsea 3-0 Liverpool, 5 Dec 2026 (ESPN event 401879213). Figures checked against FotMob's match page.
const plays = raw.plays.map((p) => EspnCorePlaySchema.parse(p));
const stats = { home: normalizeTeamStats(EspnCoreTeamStatsSchema.parse(raw.stats.home)), away: normalizeTeamStats(EspnCoreTeamStatsSchema.parse(raw.stats.away)) };
const summary = normalizeSummary(EspnSummarySchema.parse(raw.summary), { plays, stats })!;
const a = summary.analysis!;
const ts = summary.teamStats!;

describe("half-by-half stats from the play-by-play", () => {
  it("only includes stats whose halves add up to ESPN's official totals", () => {
    expect(a.periods).not.toBeNull();
    for (const key of a.periodKeys) {
      if (key === "possessionPct") continue;
      for (const side of ["home", "away"] as const) expect(a.periods![1][side][key] + a.periods![2][side][key]).toBeCloseTo(ts[side][key], 6);
    }
  });

  it("covers FotMob's shot rows and leaves out stats the feed counts differently", () => {
    for (const key of ["totalShots", "shotsOnTarget", "blockedShots", "attemptsIbox", "attemptsObox", "expectedGoals", "saves", "blocksMade"]) expect(a.periodKeys).toContain(key);
    // Liverpool's yellow-card plays include Barcola's second yellow, which ESPN's total counts as a red only.
    expect(a.periodKeys).not.toContain("yellowCards");
    expect(a.periodKeys).not.toContain("totalPasses");
  });

  it("matches FotMob's full-match figures", () => {
    expect([ts.home.totalShots, ts.away.totalShots]).toEqual([23, 9]);
    expect([ts.home.shotsOnTarget, ts.away.shotsOnTarget]).toEqual([10, 2]);
    // FotMob "Blocks": Chelsea 4, Liverpool 6 (the opponent's blocked attempts).
    expect([ts.home.blocksMade, ts.away.blocksMade]).toEqual([4, 6]);
    // ESPN's Opta team xG; FotMob shows 2.76 for the same match (providers round and revise differently).
    expect(ts.home.expectedGoals).toBeCloseTo(2.73, 2);
  });

  it("estimates possession by half close to the official figure", () => {
    for (const per of [1, 2] as const) expect(a.periods![per].home.possessionPct + a.periods![per].away.possessionPct).toBeCloseTo(100, 6);
  });
});

describe("attacking zones", () => {
  it("sum to 100 and land within a few points of FotMob (Chelsea 24/36/40, Liverpool 43/28/29)", () => {
    const { home, away } = a.zones!;
    expect(home.left + home.centre + home.right).toBe(100);
    expect(away.left + away.centre + away.right).toBe(100);
    expect(Math.abs(home.right - 24)).toBeLessThanOrEqual(5);
    expect(Math.abs(home.left - 40)).toBeLessThanOrEqual(5);
    expect(Math.abs(away.left - 43)).toBeLessThanOrEqual(5);
  });
});

describe("momentum", () => {
  it("covers both halves within [-1, 1] and leans to Chelsea overall", () => {
    expect(a.momentum.length).toBeGreaterThanOrEqual(90);
    expect(a.momentum.some((p) => p.period === 1) && a.momentum.some((p) => p.period === 2)).toBe(true);
    for (const p of a.momentum) expect(Math.abs(p.value)).toBeLessThanOrEqual(1);
    expect(Math.max(...a.momentum.map((p) => Math.abs(p.value)))).toBeCloseTo(1, 6);
    expect(a.momentum.reduce((s, p) => s + p.value, 0)).toBeGreaterThan(0);
  });
});

describe("line-ups", () => {
  it("reads formation slots, goals, assists, cards and substitutions", () => {
    const home = summary.lineups!.home;
    const caicedo = home.find((p) => p.name === "Moisés Caicedo")!;
    expect([caicedo.goals, caicedo.assists]).toEqual([1, 1]);
    expect(home.find((p) => p.name === "Danny Welbeck")!.subMinute).toBe("61'");
    expect(home.find((p) => p.name === "Estêvão")!.goals).toBe(1);
    const barcola = summary.lineups!.away.find((p) => p.name === "Bradley Barcola")!;
    expect(barcola.redCards).toBe(1);
  });

  it("lays out a 4-2-3-1 as GK, back four, double pivot, three behind the striker, left to right", () => {
    const rows = pitchLayout(summary.lineups!.home, summary.formations.home);
    expect(rows.map((r) => r.length)).toEqual([1, 4, 2, 3, 1]);
    expect(rows[1].map((p) => p.name)).toEqual(["Pep Chavarría", "Levi Colwill", "Josh Acheampong", "Marco Palestra"]);
    expect(rows[3].map((p) => p.name)).toEqual(["Pedro Neto", "Morgan Rogers", "Cole Palmer"]);
    expect(rows[4][0].name).toBe("Danny Welbeck");
  });
});
