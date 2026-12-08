export type Position = "GKP" | "DEF" | "MID" | "FWD";

export type TeamMeta = {
  slug: string;
  fplId: number;
  code: number;
  espnId: string;
  name: string;
  shortName: string;
  abbr: string;
  nickname: string;
  founded: number;
  city: string;
  stadiumId: string;
  primary: string;
  secondary: string;
  chart: string;
};

export type TeamStrength = {
  overall: number;
  overallHome: number;
  overallAway: number;
  attackHome: number;
  attackAway: number;
  defenceHome: number;
  defenceAway: number;
};

export type Team = TeamMeta & {
  id: number;
  badge: string;
  badgeAlt: string;
  badgePng: string;
  kit: string;
  kitGk: string;
  strength: TeamStrength;
};

export type Player = {
  id: number;
  code: number;
  firstName: string;
  secondName: string;
  webName: string;
  knownName: string | null;
  teamId: number;
  position: Position;
  photo: string;
  photoSmall: string;
  squadNumber: number | null;
  /** ESPN athlete id, matched by name from ESPN's club roster (null when no confident match). */
  espnId: string | null;
  status: string;
  news: string;
  chanceOfPlaying: number | null;
  minutes: number;
  starts: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  goalsConceded: number;
  ownGoals: number;
  penaltiesSaved: number;
  penaltiesMissed: number;
  yellowCards: number;
  redCards: number;
  saves: number;
  bonus: number;
  bps: number;
  influence: number;
  creativity: number;
  threat: number;
  ictIndex: number;
  tackles: number;
  cbi: number;
  recoveries: number;
  defensiveContribution: number;
  xG: number;
  xA: number;
  xGI: number;
  xGC: number;
  xGPer90: number;
  xAPer90: number;
  price: number;
  selectedBy: number;
  form: number;
  pointsPerGame: number;
  totalPoints: number;
  eventPoints: number;
  penaltiesOrder: number | null;
  freeKicksOrder: number | null;
  cornersOrder: number | null;
  birthDate: string | null;
  region: number | null;
};

export type FixtureStatIdentifier =
  | "goals_scored"
  | "assists"
  | "own_goals"
  | "penalties_saved"
  | "penalties_missed"
  | "yellow_cards"
  | "red_cards"
  | "saves"
  | "bonus"
  | "bps"
  | "defensive_contribution";

export type FixtureStatEntry = { element: number; value: number };

export type FixtureStat = {
  identifier: FixtureStatIdentifier;
  h: FixtureStatEntry[];
  a: FixtureStatEntry[];
};

export type Fixture = {
  id: number;
  code: number;
  gameweek: number | null;
  kickoff: string | null;
  homeId: number;
  awayId: number;
  homeScore: number | null;
  awayScore: number | null;
  started: boolean;
  /** Full time has been played (FPL `finished` or `finished_provisional`). */
  finished: boolean;
  finishedProvisional: boolean;
  minutes: number;
  homeDifficulty: number;
  awayDifficulty: number;
  stats: FixtureStat[];
};

export type Gameweek = {
  id: number;
  name: string;
  deadline: string;
  finished: boolean;
  dataChecked: boolean;
  isPrevious: boolean;
  isCurrent: boolean;
  isNext: boolean;
  averageScore: number | null;
  highestScore: number | null;
  mostSelected: number | null;
  mostCaptained: number | null;
  mostTransferredIn: number | null;
  topPlayer: number | null;
  topPlayerPoints: number | null;
};

export type ResultLetter = "W" | "D" | "L";

export type FormEntry = {
  fixtureId: number;
  gameweek: number | null;
  kickoff: string | null;
  opponentId: number;
  home: boolean;
  goalsFor: number;
  goalsAgainst: number;
  result: ResultLetter;
};

export type StandingRow = {
  teamId: number;
  rank: number;
  rankChange: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  ppg: number;
  form: FormEntry[];
  home: { played: number; won: number; drawn: number; lost: number; gf: number; ga: number; points: number };
  away: { played: number; won: number; drawn: number; lost: number; gf: number; ga: number; points: number };
};

export type StandingsSnapshot = {
  gameweek: number;
  rows: StandingRow[];
};

export type Bootstrap = {
  teams: Team[];
  players: Player[];
  gameweeks: Gameweek[];
  totalPlayers: number;
  fetchedAt: string;
};

export type MatchEventType = "goal" | "own-goal" | "penalty" | "penalty-missed" | "yellow" | "red" | "second-yellow" | "var" | "other";

export type MatchEvent = {
  minute: string;
  minuteValue: number;
  type: MatchEventType;
  teamId: number | null;
  espnTeamId: string | null;
  player: { name: string; espnId: string | null } | null;
  assist: { name: string; espnId: string | null } | null;
  scoreValue: number;
  text: string;
};

export type MatchState = "pre" | "in" | "post";

export type LiveMatch = {
  espnId: string;
  date: string;
  state: MatchState;
  statusDetail: string;
  statusShort: string;
  clock: string;
  completed: boolean;
  home: { teamId: number | null; espnId: string; name: string; abbr: string; score: number | null; form: string | null; winner: boolean | null };
  away: { teamId: number | null; espnId: string; name: string; abbr: string; score: number | null; form: string | null; winner: boolean | null };
  venue: { name: string; city: string | null } | null;
  attendance: number | null;
  events: MatchEvent[];
};

export type TeamMatchStats = {
  teamId: number | null;
  espnId: string;
  possession: number | null;
  shots: number | null;
  shotsOnTarget: number | null;
  fouls: number | null;
  corners: number | null;
  offsides: number | null;
  saves: number | null;
  yellowCards: number | null;
  redCards: number | null;
  penaltyGoals: number | null;
  penaltyShots: number | null;
};

export type LineupPlayer = {
  name: string;
  espnId: string | null;
  jersey: string | null;
  position: string | null;
  starter: boolean;
  subbedIn: boolean;
  subbedOut: boolean;
  /** Opta formation slot: 1 is the goalkeeper, 0 the bench. */
  formationPlace: number;
  goals: number;
  ownGoals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  /** Clock label of the substitution ("61'") for players who came on or went off. */
  subMinute: string | null;
};

export type MatchSummary = {
  espnId: string;
  date: string;
  state: MatchState;
  statusDetail: string;
  home: { teamId: number | null; espnId: string; name: string; score: number | null };
  away: { teamId: number | null; espnId: string; name: string; score: number | null };
  venue: { name: string; city: string | null } | null;
  attendance: number | null;
  referee: string | null;
  stats: { home: TeamMatchStats; away: TeamMatchStats } | null;
  events: MatchEvent[];
  lineups: { home: LineupPlayer[]; away: LineupPlayer[] } | null;
  formations: { home: string | null; away: string | null };
  headline: string | null;
  /** Every attempt with its pitch location and xG; null when ESPN has no play-by-play. */
  shots: MatchShots | null;
  /** Full team statistics (Opta via ESPN's core API), keyed by ESPN stat name; null when unavailable. */
  teamStats: { home: TeamStatMap; away: TeamStatMap } | null;
  /** Half splits, attacking zones and momentum from the core play-by-play; null without it. */
  analysis: MatchAnalysis | null;
};

/** ESPN stat name (e.g. "expectedGoalsOpenPlay", "duelsWon") → value. */
export type TeamStatMap = Record<string, number>;

/** Share (0-100) of a side's final-third actions down each flank, from that side's own attacking view. */
export type AttackZones = { left: number; centre: number; right: number };

export type MomentumPoint = {
  /** Match minute on a continuous axis: first half 0-45 (+ stoppage squeezed in), second half from 45. */
  minute: number;
  period: 1 | 2;
  /** -1 (away on top) to 1 (home on top). */
  value: number;
};

export type MatchAnalysis = {
  /**
   * Per-half team stats counted from the play-by-play. Only stats whose full-match count reproduces ESPN's official
   * figure for both sides are included, so a stat the feed counts differently is left out rather than shown wrong.
   */
  periods: { 1: { home: TeamStatMap; away: TeamStatMap }; 2: { home: TeamStatMap; away: TeamStatMap } } | null;
  /** Stat keys in `periods` (the ones that passed the check). */
  periodKeys: string[];
  zones: { home: AttackZones; away: AttackZones } | null;
  momentum: MomentumPoint[];
  /** Length of the first half on the momentum axis, including stoppage time. */
  firstHalfLength: number;
};

export type ShotOutcome = "goal" | "saved" | "off-target" | "blocked" | "woodwork";
export type ShotSituation = "open-play" | "fast-break" | "corner" | "set-piece" | "throw-in" | "free-kick" | "penalty";
export type ShotBodyPart = "right-foot" | "left-foot" | "head" | "other";

export type Shot = {
  id: string;
  side: "home" | "away";
  player: string;
  /** ESPN athlete id of the shooter, when the core feed gave one. */
  playerEspnId: string | null;
  assist: string | null;
  assistEspnId: string | null;
  /** As displayed, e.g. "45'+2'". */
  minuteLabel: string;
  period: number;
  /** Match minute; stoppage time continues past 45/90 (45'+2' → 47 in period 1). */
  minute: number;
  /** Opta-style 0-100 coordinates, attacking towards x = 100; y = 0 is the attacker's right touchline. */
  x: number;
  y: number;
  /** Where the ball crossed (or was heading for) the goal line, 0-100 across the pitch; posts at about 44.6 and 55.4. */
  goalY: number | null;
  /** Height at the goal line, 0-100; the crossbar is at about 38. */
  goalZ: number | null;
  outcome: ShotOutcome;
  situation: ShotSituation;
  bodyPart: ShotBodyPart;
  /** Expected goals, 0-1: Opta's figure from ESPN, or our estimate when ESPN has none (see `xgSource`). */
  xg: number;
  /** Expected goals on target (post-shot xG); 0 for shots off target or blocked. */
  xgot: number | null;
  xgSource: "opta" | "estimate";
  /** Distance from goal in yards, as ESPN reports it. */
  distanceYards: number | null;
  /** ESPN's goal-mouth zone, e.g. "Low Left", "High Centre". */
  targetZone: string | null;
  text: string;
};

export type OwnGoal = { side: "home" | "away"; player: string; minuteLabel: string; period: number; minute: number };

export type MatchShots = {
  shots: Shot[];
  /** Credited to the side that benefits. Not shots, so they carry no xG, but they change the score. */
  ownGoals: OwnGoal[];
  xg: { home: number; away: number };
  /** "opta" when every shot carries ESPN's official xG; "estimate" when the whole match fell back to our model. */
  source: "opta" | "estimate" | "mixed";
};

export type Stadium = {
  id: string;
  name: string;
  club: string;
  city: string;
  capacity: number;
  opened: number;
  lat: number;
  lng: number;
  wikipedia: string | null;
  description: string | null;
  image: { url: string; title: string | null; license: string | null; author: string | null; page: string | null } | null;
  /** Map imagery predates the ground (e.g. shows a building site); show the photo instead of the aerial view. */
  aerialOutdated?: boolean;
};

export type Rivalry = {
  id: string;
  name: string;
  teams: [string, string];
  heat: number;
  tagline: string;
  story: string;
  since: number;
  notableMatches: { date: string; competition: string; score: string; note: string }[];
  facts: string[];
};

export type GlossaryEntry = { label: string; short: string; definition: string; source: string };

export type RecordCard = {
  id: string;
  category: "club" | "player" | "match" | "stadium";
  title: string;
  body: string;
  teamId?: number;
  playerId?: number;
  fixtureId?: number;
  value?: string;
  date?: string | null;
};
