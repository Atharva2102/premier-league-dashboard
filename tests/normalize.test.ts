import { describe, expect, it } from "vitest";
import bootstrapRaw from "./fixtures/fpl-bootstrap.json";
import fixturesRaw from "./fixtures/fpl-fixtures.json";
import scoreboardRaw from "./fixtures/espn-scoreboard.json";
import { FplBootstrapSchema, FplFixturesSchema } from "@/lib/data/schemas/fpl";
import { EspnScoreboardSchema } from "@/lib/data/schemas/espn";
import { normalizeBootstrap, normalizeFixtures } from "@/lib/data/normalize/fpl";
import { normalizeLiveMatch } from "@/lib/data/normalize/espn";
import { TEAM_META } from "@/lib/data/teams";
import { playerPhotoChain } from "@/lib/data/images";

describe("FPL normalisation", () => {
  const bootstrap = normalizeBootstrap(FplBootstrapSchema.parse(bootstrapRaw));
  const fixtures = normalizeFixtures(FplFixturesSchema.parse(fixturesRaw));

  it("maps all 20 teams onto curated metadata with images", () => {
    expect(bootstrap.teams).toHaveLength(20);
    for (const t of bootstrap.teams) {
      expect(t.slug).toMatch(/^[a-z-]+$/);
      expect(t.espnId).not.toBe("");
      expect(t.badge).toContain(`/t${t.code}.svg`);
      expect(t.kit).toContain(`shirt_${t.code}-220.webp`);
      expect(t.primary).toMatch(/^#[0-9a-f]{6}$/i);
    }
    expect(new Set(bootstrap.teams.map((t) => t.slug)).size).toBe(20);
  });

  it("tolerates a null overall strength rating", () => {
    const raw = FplBootstrapSchema.parse(bootstrapRaw);
    raw.teams[0].strength = null;
    const teams = normalizeBootstrap(raw).teams;
    const t = teams.find((x) => x.id === raw.teams[0].id)!;
    expect(t.strength.overall).toBeGreaterThanOrEqual(0);
    expect(t.strength.overall).toBeLessThanOrEqual(5);
  });

  it("normalises players with numeric expected-goal fields and photo URLs", () => {
    expect(bootstrap.players.length).toBeGreaterThan(0);
    for (const p of bootstrap.players) {
      expect(typeof p.xG).toBe("number");
      expect(Number.isFinite(p.xG)).toBe(true);
      expect(p.photo).toBe(`https://resources.premierleague.com/premierleague25/photos/players/500x500/${p.code}.png`);
      // Fallbacks: the requested size, the small current-season size, then the older photo library.
      expect(playerPhotoChain(p.photoSmall)).toEqual([
        `https://resources.premierleague.com/premierleague25/photos/players/110x140/${p.code}.png`,
        `https://resources.premierleague.com/premierleague25/photos/players/500x500/${p.code}.png`,
        `https://resources.premierleague.com/premierleague/photos/players/250x250/p${p.code}.png`,
      ]);
      expect(["GKP", "DEF", "MID", "FWD"]).toContain(p.position);
      expect(p.knownName === null || p.knownName.length > 0).toBe(true);
    }
  });

  it("sorts fixtures by kickoff and keeps only known stat identifiers", () => {
    expect(fixtures).toHaveLength(380);
    for (let i = 1; i < fixtures.length; i++) {
      const a = fixtures[i - 1].kickoff ? Date.parse(fixtures[i - 1].kickoff!) : Infinity;
      const b = fixtures[i].kickoff ? Date.parse(fixtures[i].kickoff!) : Infinity;
      expect(a <= b).toBe(true);
    }
    const ids = new Set(fixtures.flatMap((f) => f.stats.map((s) => s.identifier)));
    expect([...ids].every((id) => ["goals_scored", "assists", "own_goals", "penalties_saved", "penalties_missed", "yellow_cards", "red_cards", "saves", "bonus", "bps", "defensive_contribution"].includes(id))).toBe(true);
  });

  it("every fixture references a team in the curated metadata", () => {
    const ids = new Set(TEAM_META.map((t) => t.fplId));
    for (const f of fixtures) {
      expect(ids.has(f.homeId)).toBe(true);
      expect(ids.has(f.awayId)).toBe(true);
    }
  });
});

describe("ESPN normalisation", () => {
  const raw = EspnScoreboardSchema.parse(scoreboardRaw);
  const matches = raw.events.map(normalizeLiveMatch);

  it("maps ESPN teams to FPL ids and classifies events", () => {
    expect(matches.length).toBe(raw.events.length);
    for (const m of matches) {
      expect(m).not.toBeNull();
      expect(m!.home.teamId).not.toBeNull();
      expect(m!.away.teamId).not.toBeNull();
      expect(["pre", "in", "post"]).toContain(m!.state);
      for (const e of m!.events) {
        expect(e.type).not.toBe("other");
        expect(e.minuteValue).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("orders events by minute", () => {
    for (const m of matches) {
      const mins = m!.events.map((e) => e.minuteValue);
      expect([...mins].sort((a, b) => a - b)).toEqual(mins);
    }
  });
});
