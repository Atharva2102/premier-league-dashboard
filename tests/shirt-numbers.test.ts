import { describe, expect, it } from "vitest";
import bootstrapRaw from "./fixtures/fpl-bootstrap.json";
import rostersRaw from "./fixtures/espn-roster-numbers.json";
import { FplBootstrapSchema } from "@/lib/data/schemas/fpl";
import { normalizeBootstrap } from "@/lib/data/normalize/fpl";
import { matchShirtNumbers, nameTokens, type NamedPlayer, type RosterEntry } from "@/lib/data/derive/shirt-numbers";

const player = (id: number, firstName: string, secondName: string, webName: string, teamId = 1): NamedPlayer => ({
  id,
  teamId,
  firstName,
  secondName,
  webName,
  knownName: null,
});

describe("shirt numbers from ESPN rosters", () => {
  it("folds accents and special letters out of names", () => {
    expect(nameTokens("Martin Ødegaard")).toEqual(["martin", "odegaard"]);
    expect(nameTokens("Đorđe Petrović")).toEqual(["dorde", "petrovic"]);
    expect(nameTokens("Ceadach O’Neill")).toEqual(["ceadach", "o", "neill"]);
  });

  it("matches long legal names, reversed name order, single names and spacing differences", () => {
    const players = [
      player(1, "Gabriel", "dos Santos Magalhães", "Gabriel"),
      player(2, "Mitoma", "Kaoru", "Mitoma"),
      player(3, "Richarlison", "de Andrade", "Richarlison"),
      player(4, "Jay", "Dasilva", "Dasilva"),
      player(5, "Benjamin", "White", "White"),
    ];
    const roster: RosterEntry[] = [
      { name: "Gabriel Magalhães", jersey: 6 },
      { name: "Kaoru Mitoma", jersey: 22 },
      { name: "Richarlison", jersey: 9 },
      { name: "Jay Da Silva", jersey: 3 },
      { name: "Ben White", jersey: 4 },
    ];
    expect(matchShirtNumbers(players, { 1: roster })).toEqual({ 1: 6, 2: 22, 3: 9, 4: 3, 5: 4 });
  });

  it("never matches across clubs and leaves ambiguous names unnumbered", () => {
    const players = [player(1, "Jacob", "Murphy", "J.Murphy", 1), player(2, "Josh", "Murphy", "Murphy", 1), player(3, "Erling", "Haaland", "Haaland", 2)];
    const numbers = matchShirtNumbers(players, { 1: [{ name: "Murphy", jersey: 23 }, { name: "Erling Haaland", jersey: 9 }], 2: [] });
    expect(numbers).toEqual({});
  });

  it("gives each roster entry to at most one player per club on recorded data", () => {
    const { players } = normalizeBootstrap(FplBootstrapSchema.parse(bootstrapRaw));
    const rosters = rostersRaw as unknown as Record<number, RosterEntry[]>;
    const numbers = matchShirtNumbers(players, rosters);
    expect(Object.keys(numbers).length).toBeGreaterThan(players.length * 0.7);
    const seen = new Set<string>();
    for (const p of players) {
      const n = numbers[p.id];
      if (!n) continue;
      expect(rosters[p.teamId].some((r) => r.jersey === n)).toBe(true);
      const key = `${p.teamId}:${n}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });
});
