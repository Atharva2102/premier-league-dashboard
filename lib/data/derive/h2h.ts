import type { Fixture, Player, Team } from "../types";
import { playedFixtures, resultFor } from "./standings";
import { clubAggregates, type ClubAggregate } from "./leaders";

export type Meeting = {
  fixture: Fixture;
  played: boolean;
  winnerId: number | null;
};

export type HeadToHead = {
  a: number;
  b: number;
  meetings: Meeting[];
  aWins: number;
  bWins: number;
  draws: number;
  aGoals: number;
  bGoals: number;
  nextMeeting: Fixture | null;
};

export function headToHead(aId: number, bId: number, fixtures: Fixture[]): HeadToHead {
  const all = fixtures.filter((f) => (f.homeId === aId && f.awayId === bId) || (f.homeId === bId && f.awayId === aId));
  const meetings: Meeting[] = all.map((f) => {
    const played = f.finished && f.homeScore !== null && f.awayScore !== null;
    let winnerId: number | null = null;
    if (played) {
      if (f.homeScore! > f.awayScore!) winnerId = f.homeId;
      else if (f.homeScore! < f.awayScore!) winnerId = f.awayId;
    }
    return { fixture: f, played, winnerId };
  });
  let aWins = 0;
  let bWins = 0;
  let draws = 0;
  let aGoals = 0;
  let bGoals = 0;
  for (const m of meetings) {
    if (!m.played) continue;
    const r = resultFor(aId, m.fixture as Fixture & { homeScore: number; awayScore: number });
    aGoals += r.goalsFor;
    bGoals += r.goalsAgainst;
    if (m.winnerId === aId) aWins++;
    else if (m.winnerId === bId) bWins++;
    else draws++;
  }
  const nextMeeting = meetings.find((m) => !m.played)?.fixture ?? null;
  return { a: aId, b: bId, meetings, aWins, bWins, draws, aGoals, bGoals, nextMeeting };
}

export type ComparisonMetric = {
  key: string;
  label: string;
  glossary: string;
  a: number;
  b: number;
  higherIsBetter: boolean;
  decimals: number;
};

export function compareClubs(aId: number, bId: number, teams: Team[], players: Player[], fixtures: Fixture[]): ComparisonMetric[] {
  const aggs = clubAggregates(teams, players, fixtures);
  const ga = aggs.find((x) => x.teamId === aId);
  const gb = aggs.find((x) => x.teamId === bId);
  if (!ga || !gb) return [];
  const pointsFor = (id: number) =>
    playedFixtures(fixtures)
      .filter((f) => f.homeId === id || f.awayId === id)
      .map((f) => resultFor(id, f))
      .reduce((s, r) => s + (r.result === "W" ? 3 : r.result === "D" ? 1 : 0), 0);
  const m = (key: keyof ClubAggregate, label: string, glossary: string, higherIsBetter = true, decimals = 0): ComparisonMetric => ({
    key,
    label,
    glossary,
    a: Number(ga[key]) || 0,
    b: Number(gb[key]) || 0,
    higherIsBetter,
    decimals,
  });
  return [
    { key: "points", label: "Points", glossary: "ppg", a: pointsFor(aId), b: pointsFor(bId), higherIsBetter: true, decimals: 0 },
    m("goals", "Goals scored", "goals"),
    m("conceded", "Goals conceded", "goalsConceded", false),
    m("xG", "Expected goals", "xG", true, 2),
    m("xGA", "Expected goals against", "xGC", false, 2),
    m("cleanSheets", "Clean sheets", "cleanSheets"),
    m("failedToScore", "Failed to score", "goals", false),
    m("yellowCards", "Yellow cards", "yellowCards", false),
    m("redCards", "Red cards", "redCards", false),
    m("tackles", "Tackles", "tackles"),
    m("cbi", "Clearances, blocks & interceptions", "cbi"),
    m("saves", "Saves", "saves"),
    m("squadValue", "FPL squad value (£m)", "price", true, 1),
  ];
}
