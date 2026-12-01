import { describe, expect, it } from "vitest";
import bootstrapRaw from "./fixtures/fpl-bootstrap.json";
import fixturesRaw from "./fixtures/fpl-fixtures.json";
import { FplBootstrapSchema, FplFixturesSchema } from "@/lib/data/schemas/fpl";
import { normalizeBootstrap, normalizeFixtures } from "@/lib/data/normalize/fpl";
import { buildStandings, currentStandings, formFor, latestPlayedGameweek, pointsByGameweek, standingsHistory, streaksFor } from "@/lib/data/derive/standings";
import { clubAggregates, leaders, setPieceDuties } from "@/lib/data/derive/leaders";
import { compareClubs, headToHead } from "@/lib/data/derive/h2h";
import { seasonRecords } from "@/lib/data/derive/records";
import type { Fixture } from "@/lib/data/types";

const { teams, players } = normalizeBootstrap(FplBootstrapSchema.parse(bootstrapRaw));
const fixtures = normalizeFixtures(FplFixturesSchema.parse(fixturesRaw));

describe("standings", () => {
  const table = currentStandings(teams, fixtures);

  it("has one row per team with ranks 1..20 and consistent totals", () => {
    expect(table).toHaveLength(20);
    expect(table.map((r) => r.rank)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    for (const r of table) {
      expect(r.won + r.drawn + r.lost).toBe(r.played);
      expect(r.points).toBe(r.won * 3 + r.drawn);
      expect(r.gd).toBe(r.gf - r.ga);
      expect(r.home.played + r.away.played).toBe(r.played);
      expect(r.home.points + r.away.points).toBe(r.points);
      expect(r.form.length).toBeLessThanOrEqual(5);
    }
  });

  it("is sorted by points, then goal difference, then goals for", () => {
    for (let i = 1; i < table.length; i++) {
      const a = table[i - 1];
      const b = table[i];
      const key = (r: typeof a) => [r.points, r.gd, r.gf];
      const [ap, ag, af] = key(a);
      const [bp, bg, bf] = key(b);
      expect(ap > bp || (ap === bp && (ag > bg || (ag === bg && af >= bf)))).toBe(true);
    }
  });

  it("total goals for equals total goals against across the league", () => {
    const gf = table.reduce((s, r) => s + r.gf, 0);
    const ga = table.reduce((s, r) => s + r.ga, 0);
    expect(gf).toBe(ga);
    const played = fixtures.filter((f) => f.finished).length;
    expect(table.reduce((s, r) => s + r.played, 0)).toBe(played * 2);
  });

  it("builds one snapshot per played gameweek and ends on the current table", () => {
    const history = standingsHistory(teams, fixtures);
    expect(history).toHaveLength(latestPlayedGameweek(fixtures));
    const last = history.at(-1)!.rows;
    expect(last.map((r) => r.teamId)).toEqual(table.map((r) => r.teamId));
    expect(last.map((r) => r.rankChange)).toEqual(table.map((r) => r.rankChange));
  });

  it("rank change compares against the previous gameweek", () => {
    const last = latestPlayedGameweek(fixtures);
    const prev = buildStandings(teams, fixtures, { upToGameweek: last - 1 });
    for (const r of table) {
      const p = prev.find((x) => x.teamId === r.teamId)!;
      expect(r.rankChange).toBe(p.rank - r.rank);
    }
  });

  it("form entries describe real fixtures from the team's point of view", () => {
    const t = teams[0];
    const form = formFor(t.id, fixtures);
    for (const e of form) {
      const f = fixtures.find((x) => x.id === e.fixtureId)!;
      expect(f.finished).toBe(true);
      expect(e.home ? f.homeId : f.awayId).toBe(t.id);
      const expected = e.goalsFor > e.goalsAgainst ? "W" : e.goalsFor < e.goalsAgainst ? "L" : "D";
      expect(e.result).toBe(expected);
    }
  });

  it("streaks never exceed matches played and points-by-gameweek sums to table points", () => {
    for (const r of table) {
      const s = streaksFor(r.teamId, fixtures);
      expect(s.longestUnbeaten).toBeLessThanOrEqual(r.played);
      expect(s.longestWin).toBeLessThanOrEqual(s.longestUnbeaten);
      const pts = pointsByGameweek(teams, fixtures).find((x) => x.teamId === r.teamId)!;
      expect(pts.points.reduce<number>((a, p) => a + (p ?? 0), 0)).toBe(r.points);
    }
  });

  it("an unplayed season yields an all-zero table", () => {
    const none: Fixture[] = fixtures.map((f) => ({ ...f, finished: false, homeScore: null, awayScore: null }));
    const rows = currentStandings(teams, none);
    expect(rows.every((r) => r.played === 0 && r.points === 0 && r.rankChange === 0)).toBe(true);
    expect(standingsHistory(teams, none)).toHaveLength(0);
  });
});

describe("leaders", () => {
  it("ranks descending with shared ranks for ties", () => {
    const rows = leaders(players, "goals", { limit: 15 });
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].value).toBeLessThanOrEqual(rows[i - 1].value);
      if (rows[i].value === rows[i - 1].value) expect(rows[i].rank).toBe(rows[i - 1].rank);
      else expect(rows[i].rank).toBe(i + 1);
    }
  });

  it("applies position and minute filters", () => {
    expect(leaders(players, "saves").every((r) => r.player.position === "GKP")).toBe(true);
    expect(leaders(players, "xGDelta").every((r) => r.player.minutes >= 180)).toBe(true);
    expect(leaders(players, "xGC").every((r) => r.player.minutes >= 450)).toBe(true);
    const t = teams[0];
    expect(leaders(players, "minutes", { teamId: t.id }).every((r) => r.player.teamId === t.id)).toBe(true);
  });

  it("set-piece duties are ordered and capped at three", () => {
    for (const d of setPieceDuties(teams, players)) {
      expect(d.penalties.length).toBeLessThanOrEqual(3);
      for (let i = 1; i < d.penalties.length; i++) expect(d.penalties[i].penaltiesOrder!).toBeGreaterThanOrEqual(d.penalties[i - 1].penaltiesOrder!);
    }
  });

  it("club aggregates agree with the table", () => {
    const table = currentStandings(teams, fixtures);
    for (const a of clubAggregates(teams, players, fixtures)) {
      const r = table.find((x) => x.teamId === a.teamId)!;
      expect(a.played).toBe(r.played);
      expect(a.goals).toBe(r.gf);
      expect(a.conceded).toBe(r.ga);
      expect(a.homeGoals + a.awayGoals).toBe(r.gf);
    }
  });
});

describe("head to head and records", () => {
  it("finds both league meetings and tallies results", () => {
    const [a, b] = teams;
    const h = headToHead(a.id, b.id, fixtures);
    expect(h.meetings).toHaveLength(2);
    expect(h.aWins + h.bWins + h.draws).toBe(h.meetings.filter((m) => m.played).length);
    expect(h.nextMeeting === null || !h.nextMeeting.finished).toBe(true);
  });

  it("compares clubs over a fixed metric set", () => {
    const [a, b] = teams;
    const m = compareClubs(a.id, b.id, teams, players, fixtures);
    expect(m.map((x) => x.key)).toContain("points");
    expect(m.every((x) => Number.isFinite(x.a) && Number.isFinite(x.b))).toBe(true);
  });

  it("produces record cards with unique ids and valid references", () => {
    const cards = seasonRecords(teams, players, fixtures);
    expect(cards.length).toBeGreaterThan(0);
    expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length);
    for (const c of cards) {
      if (c.teamId) expect(teams.some((t) => t.id === c.teamId)).toBe(true);
      if (c.fixtureId) expect(fixtures.some((f) => f.id === c.fixtureId)).toBe(true);
    }
  });
});
