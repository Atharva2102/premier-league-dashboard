import type { Fixture, Player, RecordCard, Team } from "../types";
import { currentStandings, playedFixtures, resultFor, streaksFor } from "./standings";
import { leaders } from "./leaders";

function teamName(teams: Team[], id: number) {
  return teams.find((t) => t.id === id)?.name ?? `Team ${id}`;
}

function playerName(p: Player) {
  return p.knownName ?? `${p.firstName} ${p.secondName}`.trim();
}

function scoreline(teams: Team[], f: Fixture & { homeScore: number; awayScore: number }) {
  return `${teamName(teams, f.homeId)} ${f.homeScore}–${f.awayScore} ${teamName(teams, f.awayId)}`;
}

/** Headline records and milestones for the season so far. Pure function; safe to cache. */
export function seasonRecords(teams: Team[], players: Player[], fixtures: Fixture[]): RecordCard[] {
  const played = playedFixtures(fixtures);
  const cards: RecordCard[] = [];
  if (!played.length) return cards;

  const playerById = new Map(players.map((p) => [p.id, p]));
  const table = currentStandings(teams, fixtures);

  // Match records
  const biggestWin = [...played].sort(
    (a, b) => Math.abs(b.homeScore - b.awayScore) - Math.abs(a.homeScore - a.awayScore) || b.homeScore + b.awayScore - (a.homeScore + a.awayScore),
  )[0];
  if (biggestWin && Math.abs(biggestWin.homeScore - biggestWin.awayScore) >= 3) {
    cards.push({
      id: `biggest-win-${biggestWin.id}`,
      category: "match",
      title: "Biggest winning margin",
      body: scoreline(teams, biggestWin),
      value: `${Math.abs(biggestWin.homeScore - biggestWin.awayScore)} goals`,
      fixtureId: biggestWin.id,
      date: biggestWin.kickoff,
      teamId: biggestWin.homeScore > biggestWin.awayScore ? biggestWin.homeId : biggestWin.awayId,
    });
  }
  const highest = [...played].sort((a, b) => b.homeScore + b.awayScore - (a.homeScore + a.awayScore))[0];
  if (highest && highest.homeScore + highest.awayScore >= 5) {
    cards.push({
      id: `highest-scoring-${highest.id}`,
      category: "match",
      title: "Highest-scoring match",
      body: scoreline(teams, highest),
      value: `${highest.homeScore + highest.awayScore} goals`,
      fixtureId: highest.id,
      date: highest.kickoff,
    });
  }
  const cardsIn = (f: Fixture) => {
    const y = f.stats.find((s) => s.identifier === "yellow_cards");
    const r = f.stats.find((s) => s.identifier === "red_cards");
    const count = (s?: { h: { value: number }[]; a: { value: number }[] }) => (s ? [...s.h, ...s.a].reduce((n, e) => n + e.value, 0) : 0);
    return { yellow: count(y), red: count(r) };
  };
  const mostCards = [...played].map((f) => ({ f, c: cardsIn(f) })).sort((a, b) => b.c.yellow + 3 * b.c.red - (a.c.yellow + 3 * a.c.red))[0];
  if (mostCards && mostCards.c.yellow + mostCards.c.red >= 6) {
    cards.push({
      id: `most-cards-${mostCards.f.id}`,
      category: "match",
      title: "Most ill-tempered match",
      body: `${scoreline(teams, mostCards.f)} — ${mostCards.c.yellow} yellow${mostCards.c.red ? `, ${mostCards.c.red} red` : ""}`,
      value: `${mostCards.c.yellow + mostCards.c.red} cards`,
      fixtureId: mostCards.f.id,
      date: mostCards.f.kickoff,
    });
  }
  // Hat-tricks
  for (const f of played) {
    const g = f.stats.find((s) => s.identifier === "goals_scored");
    if (!g) continue;
    for (const side of [g.h, g.a]) {
      for (const e of side) {
        if (e.value >= 3) {
          const p = playerById.get(e.element);
          if (!p) continue;
          cards.push({
            id: `hat-trick-${f.id}-${p.id}`,
            category: "player",
            title: e.value >= 4 ? `${e.value}-goal haul` : "Hat-trick",
            body: `${playerName(p)} scored ${e.value} in ${scoreline(teams, f)}`,
            value: `${e.value} goals`,
            playerId: p.id,
            teamId: p.teamId,
            fixtureId: f.id,
            date: f.kickoff,
          });
        }
      }
    }
  }

  // Club records
  const topAttack = [...table].sort((a, b) => b.gf - a.gf)[0];
  const bestDefence = [...table].sort((a, b) => a.ga - b.ga)[0];
  if (topAttack)
    cards.push({
      id: "top-attack",
      category: "club",
      title: "Most prolific attack",
      body: `${teamName(teams, topAttack.teamId)} have scored ${topAttack.gf} goals in ${topAttack.played} matches.`,
      value: `${topAttack.gf} goals`,
      teamId: topAttack.teamId,
      date: null,
    });
  if (bestDefence)
    cards.push({
      id: "best-defence",
      category: "club",
      title: "Meanest defence",
      body: `${teamName(teams, bestDefence.teamId)} have conceded only ${bestDefence.ga} in ${bestDefence.played} matches.`,
      value: `${bestDefence.ga} conceded`,
      teamId: bestDefence.teamId,
      date: null,
    });
  const streaks = teams.map((t) => ({ t, s: streaksFor(t.id, fixtures) }));
  const longestUnbeaten = [...streaks].sort((a, b) => b.s.longestUnbeaten - a.s.longestUnbeaten)[0];
  if (longestUnbeaten && longestUnbeaten.s.longestUnbeaten >= 4)
    cards.push({
      id: "longest-unbeaten",
      category: "club",
      title: "Longest unbeaten run",
      body: `${longestUnbeaten.t.name} went ${longestUnbeaten.s.longestUnbeaten} matches without defeat.`,
      value: `${longestUnbeaten.s.longestUnbeaten} matches`,
      teamId: longestUnbeaten.t.id,
      date: null,
    });
  const longestWin = [...streaks].sort((a, b) => b.s.longestWin - a.s.longestWin)[0];
  if (longestWin && longestWin.s.longestWin >= 3)
    cards.push({
      id: "longest-winning",
      category: "club",
      title: "Longest winning streak",
      body: `${longestWin.t.name} won ${longestWin.s.longestWin} in a row.`,
      value: `${longestWin.s.longestWin} wins`,
      teamId: longestWin.t.id,
      date: null,
    });
  const bestAway = [...table].sort((a, b) => b.away.points - a.away.points || b.away.gf - b.away.ga - (a.away.gf - a.away.ga))[0];
  if (bestAway && bestAway.away.played >= 3)
    cards.push({
      id: "best-away",
      category: "club",
      title: "Best travellers",
      body: `${teamName(teams, bestAway.teamId)} have taken ${bestAway.away.points} points from ${bestAway.away.played} away matches.`,
      value: `${bestAway.away.points} away pts`,
      teamId: bestAway.teamId,
      date: null,
    });
  const homeFortress = [...table].sort((a, b) => b.home.points - a.home.points || a.home.ga - b.home.ga)[0];
  if (homeFortress && homeFortress.home.played >= 3)
    cards.push({
      id: "fortress",
      category: "club",
      title: "Home fortress",
      body: `${teamName(teams, homeFortress.teamId)} have ${homeFortress.home.points} points and ${homeFortress.home.ga} goals conceded at home.`,
      value: `${homeFortress.home.points} home pts`,
      teamId: homeFortress.teamId,
      date: null,
    });

  // Player records
  const pushLeader = (
    id: string,
    title: string,
    key: Parameters<typeof leaders>[1],
    fmt: (v: number) => string,
    bodyFn: (p: Player, v: number) => string,
  ) => {
    const [top] = leaders(players, key, { limit: 1 });
    if (top && top.value > 0)
      cards.push({ id, category: "player", title, body: bodyFn(top.player, top.value), value: fmt(top.value), playerId: top.player.id, teamId: top.player.teamId, date: null });
  };
  pushLeader("golden-boot", "Golden Boot leader", "goals", (v) => `${v} goals`, (p, v) => `${playerName(p)} leads the scoring charts with ${v} goals from ${p.xG.toFixed(2)} xG.`);
  pushLeader("playmaker", "Playmaker leader", "assists", (v) => `${v} assists`, (p, v) => `${playerName(p)} has ${v} assists (${p.xA.toFixed(2)} xA).`);
  pushLeader("golden-glove", "Golden Glove leader", "cleanSheets", (v) => `${v} clean sheets`, (p, v) => `${playerName(p)} has kept ${v} clean sheets.`);
  pushLeader("clinical", "Most clinical finisher", "xGDelta", (v) => `+${v.toFixed(2)} vs xG`, (p, v) => `${playerName(p)} has scored ${p.goals} from ${p.xG.toFixed(2)} xG, outperforming by ${v.toFixed(2)}.`);
  pushLeader("most-saves", "Busiest keeper", "saves", (v) => `${v} saves`, (p, v) => `${playerName(p)} has made ${v} saves.`);
  pushLeader("most-cards", "Most cautioned", "yellowCards", (v) => `${v} yellows`, (p, v) => `${playerName(p)} has collected ${v} yellow cards.`);
  pushLeader("ball-winner", "Ball winner", "tackles", (v) => `${v} tackles`, (p, v) => `${playerName(p)} has won ${v} tackles.`);

  return cards;
}

export function latestResults(teams: Team[], fixtures: Fixture[], n = 10) {
  return playedFixtures(fixtures)
    .slice(-n)
    .reverse()
    .map((f) => ({ fixture: f, home: resultFor(f.homeId, f), away: resultFor(f.awayId, f), label: scoreline(teams, f) }));
}
