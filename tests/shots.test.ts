import { describe, expect, it } from "vitest";
import summaryRaw from "./fixtures/espn-summary-shots.json";
import coreRaw from "./fixtures/espn-core-nfo-che.json";
import { EspnSummarySchema } from "@/lib/data/schemas/espn";
import { matchMinute, normalizeSummary, normalizeTeamStats } from "@/lib/data/normalize/espn";
import { EspnCorePlaySchema, EspnCoreTeamStatsSchema } from "@/lib/data/schemas/espn-core";
import { estimateXg, PENALTY_XG, shotGeometry } from "@/lib/data/derive/xg";

// Manchester United 0-4 Brentford, 28 Nov 2026 (ESPN event 401879226): 25 + 12 shots in the box score.
const summary = normalizeSummary(EspnSummarySchema.parse(summaryRaw))!;
const shots = summary.shots!;

describe("shots from ESPN play-by-play", () => {
  it("finds every attempt the box score counts, on the right side", () => {
    expect(shots.shots.filter((s) => s.side === "home")).toHaveLength(summary.stats!.home.shots!);
    expect(shots.shots.filter((s) => s.side === "away")).toHaveLength(summary.stats!.away.shots!);
  });

  it("agrees with the score", () => {
    const goals = (side: "home" | "away") => shots.shots.filter((s) => s.side === side && s.outcome === "goal").length + shots.ownGoals.filter((o) => o.side === side).length;
    expect(goals("home")).toBe(summary.home.score);
    expect(goals("away")).toBe(summary.away.score);
  });

  it("keeps coordinates on the pitch and xG in range, summing to the team totals", () => {
    for (const s of shots.shots) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThanOrEqual(100);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThanOrEqual(100);
      expect(s.xg).toBeGreaterThan(0);
      expect(s.xg).toBeLessThan(1);
      expect(s.player).not.toBe("");
    }
    const sum = shots.shots.filter((s) => s.side === "away").reduce((a, s) => a + s.xg, 0);
    expect(shots.xg.away).toBeCloseTo(sum, 10);
  });

  it("reads body part, situation and assist from the commentary", () => {
    const maguire = shots.shots.find((s) => s.player === "Harry Maguire" && s.outcome === "woodwork")!;
    expect(maguire.bodyPart).toBe("head");
    expect(maguire.situation).toBe("corner");
    expect(maguire.assist).toBe("Diogo Dalot");
    const wilson = shots.shots.find((s) => s.player === "Callum Wilson" && s.outcome === "goal")!;
    expect(wilson.bodyPart).toBe("right-foot");
    expect(wilson.assist).toBe("Dango Ouattara");
    expect(wilson.minute).toBe(19);
  });

  it("keeps shots in match order", () => {
    const minutes = shots.shots.map((s) => s.minute);
    expect(minutes).toEqual([...minutes].sort((a, b) => a - b));
  });
});

describe("match minute", () => {
  it("adds stoppage time to the half it belongs to", () => {
    expect(matchMinute("45'+2'", 2700)).toBe(47);
    expect(matchMinute("90'+4'", 5400)).toBe(94);
    expect(matchMinute("67'", 4000)).toBe(67);
    expect(matchMinute("", 1089)).toBe(19);
  });
});

describe("xG model", () => {
  it("is higher closer to goal and centrally", () => {
    const at = (x: number, y: number) => estimateXg({ x, y, bodyPart: "right-foot", situation: "open-play" });
    expect(at(95, 50)).toBeGreaterThan(at(89, 50));
    expect(at(89, 50)).toBeGreaterThan(at(83, 50));
    expect(at(83, 50)).toBeGreaterThan(at(71, 50));
    expect(at(95, 50)).toBeGreaterThan(at(97, 15));
  });

  it("rates headers below the same shot with the foot, and penalties at the fixed value", () => {
    const foot = estimateXg({ x: 92, y: 50, bodyPart: "right-foot", situation: "open-play" });
    const head = estimateXg({ x: 92, y: 50, bodyPart: "head", situation: "open-play" });
    expect(head).toBeLessThan(foot);
    expect(estimateXg({ x: 89, y: 50, bodyPart: "left-foot", situation: "penalty" })).toBe(PENALTY_XG);
  });

  it("measures the goal mouth angle correctly", () => {
    const { distance, angle } = shotGeometry(100 - (11 / 105) * 100, 50); // penalty spot, 11 m out
    expect(distance).toBeCloseTo(11, 5);
    expect(angle).toBeCloseTo(2 * Math.atan(3.66 / 11), 5);
  });
});

// Nottingham Forest 3-2 Chelsea, 27 Nov 2026 (ESPN 401879225). ESPN's match page shows xG 1.45 v 1.22,
// xG open play 0.46 v 1.01, set play 0.20 v 0.20, xGOT 2.79 v 1.75; Delap's 2' shot is 0.06 xG / 0.15 xGOT, 22 yds.

describe("official xG from ESPN's core feed", () => {
  const plays = coreRaw.plays.map((p) => EspnCorePlaySchema.parse(p));
  const stats = { home: normalizeTeamStats(EspnCoreTeamStatsSchema.parse(coreRaw.stats.home)), away: normalizeTeamStats(EspnCoreTeamStatsSchema.parse(coreRaw.stats.away)) };
  const raw = EspnSummarySchema.parse(coreRaw.summary);
  const match = normalizeSummary(raw, { plays, stats })!;
  const s = match.shots!;

  it("uses Opta's xG for every shot and matches ESPN's team totals", () => {
    expect(s.source).toBe("opta");
    expect(s.shots).toHaveLength(19);
    expect(s.xg.home).toBeCloseTo(1.45, 2);
    expect(s.xg.away).toBeCloseTo(1.22, 2);
    expect(s.xg.home).toBeCloseTo(stats.home.expectedGoals, 2);
    expect(s.xg.away).toBeCloseTo(stats.away.expectedGoals, 2);
  });

  it("carries the shot detail ESPN shows", () => {
    const delap = s.shots.find((x) => x.minuteLabel === "2'")!;
    expect(delap.player).toBe("Liam Delap");
    expect(delap.side).toBe("home");
    expect(delap.xg).toBeCloseTo(0.062, 3);
    expect(delap.xgot).toBeCloseTo(0.147, 3);
    expect(delap.distanceYards).toBe(22);
    expect(delap.situation).toBe("open-play");
    expect(delap.bodyPart).toBe("left-foot");
    expect(delap.targetZone).toBe("High Centre");
    expect(delap.outcome).toBe("saved");
    expect(delap.playerEspnId).not.toBeNull();
    const pen = s.shots.find((x) => x.situation === "penalty")!;
    expect(pen.outcome).toBe("goal");
    expect(pen.player).toBe("Morgan Gibbs-White");
  });

  it("names every shooter and reproduces the score", () => {
    for (const x of s.shots) expect(x.player).not.toBe("");
    const goals = (side: "home" | "away") => s.shots.filter((x) => x.side === side && x.outcome === "goal").length + s.ownGoals.filter((o) => o.side === side).length;
    expect(goals("home")).toBe(3);
    expect(goals("away")).toBe(2);
  });

  it("exposes the full team statistics", () => {
    expect(stats.home.expectedGoalsOpenPlay).toBeCloseTo(0.46, 2);
    expect(stats.away.expectedGoalsOpenPlay).toBeCloseTo(1.01, 2);
    expect(stats.home.expectedGoalsOnTarget).toBeCloseTo(2.79, 2);
    expect(stats.away.duelsWon).toBe(51);
    expect(Object.keys(stats.home).length).toBeGreaterThan(150);
    expect(match.teamStats?.home.accuratePasses).toBe(244);
  });

  it("falls back to commentary locations and our estimate when the core feed is missing", () => {
    const fallback = normalizeSummary(raw, { plays: null, stats: null })!;
    expect(fallback.shots?.source).toBe("estimate");
    expect(fallback.shots?.shots).toHaveLength(19);
    expect(fallback.teamStats).toBeNull();
  });
});
