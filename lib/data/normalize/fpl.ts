import type { FplBootstrap, FplFixture } from "../schemas/fpl";
import type { Bootstrap, Fixture, FixtureStat, FixtureStatIdentifier, Gameweek, Player, Position, Team } from "../types";
import { badgeAltUrl, badgePngUrl, badgeUrl, kitUrl, playerPhotoUrl } from "../images";
import { TEAM_META } from "../teams";

const POSITIONS: Record<number, Position> = { 1: "GKP", 2: "DEF", 3: "MID", 4: "FWD" };

const KNOWN_STAT_IDS = new Set<FixtureStatIdentifier>([
  "goals_scored",
  "assists",
  "own_goals",
  "penalties_saved",
  "penalties_missed",
  "yellow_cards",
  "red_cards",
  "saves",
  "bonus",
  "bps",
  "defensive_contribution",
]);

/** FPL's 1–5 overall rating, approximated from the ~1000–1400 home/away ratings when the feed omits it. */
function derivedStrength(home: number, away: number): number {
  const avg = (home + away) / 2;
  if (!avg) return 0;
  return Math.min(5, Math.max(1, Math.round((avg - 1000) / 100) + 1));
}

export function normalizeTeams(raw: FplBootstrap["teams"]): Team[] {
  return raw
    .map((t) => {
      const meta = TEAM_META.find((m) => m.fplId === t.id || m.code === t.code);
      const base = meta ?? {
        slug: t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        fplId: t.id,
        code: t.code,
        espnId: "",
        name: t.name,
        shortName: t.short_name,
        abbr: t.short_name,
        nickname: "",
        founded: 0,
        city: "",
        stadiumId: "",
        primary: "#37003c",
        secondary: "#ffffff",
        chart: "#8884d8",
      };
      return {
        ...base,
        id: t.id,
        badge: badgeUrl(t.code),
        badgeAlt: badgeAltUrl(t.code),
        badgePng: badgePngUrl(t.code),
        kit: kitUrl(t.code),
        kitGk: kitUrl(t.code, true),
        strength: {
          overall: t.strength ?? derivedStrength(t.strength_overall_home ?? 0, t.strength_overall_away ?? 0),
          overallHome: t.strength_overall_home ?? 0,
          overallAway: t.strength_overall_away ?? 0,
          attackHome: t.strength_attack_home ?? 0,
          attackAway: t.strength_attack_away ?? 0,
          defenceHome: t.strength_defence_home ?? 0,
          defenceAway: t.strength_defence_away ?? 0,
        },
      } satisfies Team;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function normalizePlayers(raw: FplBootstrap["elements"]): Player[] {
  return raw.map((e) => ({
    id: e.id,
    code: e.code,
    firstName: e.first_name,
    secondName: e.second_name,
    webName: e.web_name,
    knownName: e.known_name || null,
    teamId: e.team,
    position: POSITIONS[e.element_type] ?? "MID",
    photo: playerPhotoUrl(e.code),
    photoSmall: playerPhotoUrl(e.code, "110x140"),
    squadNumber: e.squad_number ?? null,
    espnId: null,
    status: e.status,
    news: e.news,
    chanceOfPlaying: e.chance_of_playing_next_round ?? null,
    minutes: e.minutes,
    starts: e.starts,
    goals: e.goals_scored,
    assists: e.assists,
    cleanSheets: e.clean_sheets,
    goalsConceded: e.goals_conceded,
    ownGoals: e.own_goals,
    penaltiesSaved: e.penalties_saved,
    penaltiesMissed: e.penalties_missed,
    yellowCards: e.yellow_cards,
    redCards: e.red_cards,
    saves: e.saves,
    bonus: e.bonus,
    bps: e.bps,
    influence: e.influence,
    creativity: e.creativity,
    threat: e.threat,
    ictIndex: e.ict_index,
    tackles: e.tackles,
    cbi: e.clearances_blocks_interceptions,
    recoveries: e.recoveries,
    defensiveContribution: e.defensive_contribution,
    xG: e.expected_goals,
    xA: e.expected_assists,
    xGI: e.expected_goal_involvements,
    xGC: e.expected_goals_conceded,
    xGPer90: e.expected_goals_per_90,
    xAPer90: e.expected_assists_per_90,
    price: e.now_cost / 10,
    selectedBy: e.selected_by_percent,
    form: e.form,
    pointsPerGame: e.points_per_game,
    totalPoints: e.total_points,
    eventPoints: e.event_points,
    penaltiesOrder: e.penalties_order ?? null,
    freeKicksOrder: e.direct_freekicks_order ?? null,
    cornersOrder: e.corners_and_indirect_freekicks_order ?? null,
    birthDate: e.birth_date ?? null,
    region: e.region ?? null,
  }));
}

export function normalizeGameweeks(raw: FplBootstrap["events"]): Gameweek[] {
  return raw.map((ev) => ({
    id: ev.id,
    name: ev.name,
    deadline: ev.deadline_time,
    finished: ev.finished,
    dataChecked: ev.data_checked,
    isPrevious: ev.is_previous,
    isCurrent: ev.is_current,
    isNext: ev.is_next,
    averageScore: ev.average_entry_score ?? null,
    highestScore: ev.highest_score ?? null,
    mostSelected: ev.most_selected ?? null,
    mostCaptained: ev.most_captained ?? null,
    mostTransferredIn: ev.most_transferred_in ?? null,
    topPlayer: ev.top_element ?? null,
    topPlayerPoints: ev.top_element_info?.points ?? null,
  }));
}

export function normalizeBootstrap(raw: FplBootstrap, fetchedAt = ""): Bootstrap {
  return {
    teams: normalizeTeams(raw.teams),
    players: normalizePlayers(raw.elements),
    gameweeks: normalizeGameweeks(raw.events),
    totalPlayers: raw.total_players ?? 0,
    fetchedAt,
  };
}

export function normalizeFixture(f: FplFixture): Fixture {
  const stats: FixtureStat[] = f.stats
    .filter((s): s is typeof s & { identifier: FixtureStatIdentifier } => KNOWN_STAT_IDS.has(s.identifier as FixtureStatIdentifier))
    .map((s) => ({ identifier: s.identifier, h: s.h, a: s.a }));
  return {
    id: f.id,
    code: f.code,
    gameweek: f.event,
    kickoff: f.kickoff_time,
    homeId: f.team_h,
    awayId: f.team_a,
    homeScore: f.team_h_score,
    awayScore: f.team_a_score,
    started: Boolean(f.started),
    // FPL only sets `finished` once bonus points are confirmed (often a day or more after full time);
    // `finished_provisional` flips at the final whistle. Treat either as a played match so results,
    // standings and form update as soon as a game ends.
    finished: f.finished || (f.finished_provisional ?? false),
    finishedProvisional: f.finished_provisional ?? f.finished,
    minutes: f.minutes,
    homeDifficulty: f.team_h_difficulty,
    awayDifficulty: f.team_a_difficulty,
    stats,
  };
}

export function normalizeFixtures(raw: FplFixture[]): Fixture[] {
  return raw.map(normalizeFixture).sort((a, b) => {
    const ka = a.kickoff ? Date.parse(a.kickoff) : Number.MAX_SAFE_INTEGER;
    const kb = b.kickoff ? Date.parse(b.kickoff) : Number.MAX_SAFE_INTEGER;
    return ka - kb || a.id - b.id;
  });
}
