import type { TeamStatMap } from "@/lib/data/types";

/**
 * Which of ESPN's ~170 team statistics the match page shows, grouped as on ESPN's match page. Keys are ESPN
 * stat names (see the core API's competitors/{id}/statistics). Rows whose key is missing for either side are
 * skipped, so a stat ESPN drops simply disappears.
 */
export type StatDef = {
  key: string;
  label: string;
  format?: "int" | "dec1" | "dec2" | "pct";
  /** Show "(76%)" beside the value: key / of. */
  pctOf?: string;
  glossary?: string;
};

export type StatGroup = { id: string; title: string; rows: StatDef[] };

export const SUMMARY_ROWS: StatDef[] = [
  { key: "expectedGoals", label: "Expected goals", format: "dec2", glossary: "matchXg" },
  { key: "possessionPct", label: "Possession", format: "pct", glossary: "possession" },
  { key: "shotsOnTarget", label: "Shots on goal", pctOf: "totalShots", glossary: "shotsOnTarget" },
  { key: "bigChanceCreated", label: "Big chances created", glossary: "bigChance" },
  { key: "wonCorners", label: "Corners won", glossary: "corners" },
  { key: "accuratePasses", label: "Accurate passes", pctOf: "totalPasses" },
  { key: "duelsWon", label: "Duels won" },
  { key: "saves", label: "Saves", glossary: "saves" },
  { key: "foulsCommitted", label: "Fouls committed", glossary: "fouls" },
];

export const EXPECTED_GOALS: StatGroup = {
  id: "xg",
  title: "Expected goals",
  rows: [
    { key: "expectedGoals", label: "Expected goals (xG)", format: "dec2", glossary: "matchXg" },
    { key: "expectedGoalsOpenPlay", label: "xG open play", format: "dec2", glossary: "xgOpenPlay" },
    { key: "expectedGoalsSetPlay", label: "xG set play", format: "dec2", glossary: "xgSetPlay" },
    { key: "expectedGoalsNonPenalty", label: "Non-penalty xG", format: "dec2", glossary: "npxg" },
    { key: "expectedGoalsOnTarget", label: "xG on target (xGOT)", format: "dec2", glossary: "xgot" },
    { key: "expectedAssists", label: "Expected assists (xA)", format: "dec2", glossary: "xa" },
  ],
};

export const SHOTS: StatGroup = {
  id: "shots",
  title: "Shots",
  rows: [
    { key: "shotsOnTarget", label: "Shots on goal", glossary: "shotsOnTarget" },
    { key: "totalShots", label: "Shots", glossary: "shots" },
    { key: "shotsOffTarget", label: "Shots off target" },
    { key: "blockedShots", label: "Shots blocked" },
    { key: "hitWoodwork", label: "Hit woodwork" },
    { key: "attemptsIbox", label: "Attempts inside box" },
    { key: "attemptsObox", label: "Attempts outside box" },
  ],
};

export const ATTACK: StatGroup = {
  id: "attack",
  title: "Attack",
  rows: [
    { key: "bigChanceCreated", label: "Big chances created", glossary: "bigChance" },
    { key: "bigChanceMissed", label: "Big chances missed", glossary: "bigChance" },
    { key: "totalThroughBalls", label: "Through balls" },
    { key: "touchesInOppBox", label: "Touches in opposition box" },
    { key: "penAreaEntries", label: "Penalty area entries" },
    { key: "finalThirdEntries", label: "Final third entries" },
    { key: "fouledFinalThird", label: "Fouled in final third" },
    { key: "wonCorners", label: "Corners won", glossary: "corners" },
  ],
};

export const PASSES: StatGroup = {
  id: "passes",
  title: "Passes",
  rows: [
    { key: "accuratePasses", label: "Accurate passes", pctOf: "totalPasses" },
    { key: "totalPasses", label: "Passes" },
    { key: "totalBackZonePass", label: "Passes in own half" },
    { key: "totalFwdZonePass", label: "Passes in opposition half" },
    { key: "accurateLongBalls", label: "Accurate long balls", pctOf: "totalLongBalls" },
    { key: "accurateCrosses", label: "Accurate crosses", pctOf: "totalCrosses" },
    { key: "totalThrows", label: "Throw-ins" },
  ],
};

export const GOALKEEPING: StatGroup = {
  id: "goalkeeping",
  title: "Goalkeeping",
  rows: [
    { key: "saves", label: "Saves", glossary: "saves" },
    { key: "shotsFaced", label: "Shots faced" },
    { key: "goalsPrevented", label: "Goals prevented", format: "dec2", glossary: "goalsPrevented" },
    { key: "goalKicks", label: "Goal kicks" },
    { key: "totalHighClaim", label: "High claims" },
    { key: "penaltyKicksSaved", label: "Penalties saved" },
  ],
};

export const DEFENCE: StatGroup = {
  id: "defence",
  title: "Defence",
  rows: [
    { key: "effectiveTackles", label: "Tackles won" },
    { key: "interceptions", label: "Interceptions" },
    { key: "totalClearance", label: "Clearances" },
    { key: "blocksMade", label: "Blocks", glossary: "blocks" },
    { key: "ballRecovery", label: "Recoveries" },
    { key: "possWonAtt3rd", label: "Possession won in final third" },
    { key: "ppda", label: "PPDA", format: "dec1", glossary: "ppda" },
  ],
};

export const DUELS: StatGroup = {
  id: "duels",
  title: "Duels",
  rows: [
    { key: "duelsWon", label: "Duels won" },
    { key: "groundDuelsWon", label: "Ground duels won" },
    { key: "aerialsWon", label: "Aerials won" },
    { key: "wonContest", label: "Dribbles completed", pctOf: "totalContest" },
  ],
};

export const DISCIPLINE: StatGroup = {
  id: "fouls",
  title: "Fouls",
  rows: [
    { key: "foulsCommitted", label: "Fouls committed", glossary: "fouls" },
    { key: "offsides", label: "Offsides", glossary: "offsides" },
    { key: "yellowCards", label: "Yellow cards" },
    { key: "redCards", label: "Red cards" },
  ],
};

export function formatStat(def: StatDef, stats: TeamStatMap): { value: string; pct: string | null } | null {
  const v = stats[def.key];
  if (v === undefined) return null;
  const value = def.format === "dec2" ? v.toFixed(2) : def.format === "dec1" ? v.toFixed(1) : def.format === "pct" ? `${Math.round(v)}%` : String(Math.round(v));
  const den = def.pctOf ? stats[def.pctOf] : undefined;
  const pct = den ? `${Math.round((v / den) * 100)}%` : null;
  return { value, pct };
}
