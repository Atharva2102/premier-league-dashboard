import type { ShotBodyPart, ShotSituation } from "../types";

/**
 * Estimated expected goals (xG) for one shot.
 *
 * ESPN gives every attempt's location but no xG, so this is our own model: a logistic regression on
 * distance, the angle the goal mouth subtends, header and situation. It was fitted to the 3,117 non-penalty
 * shots (286 goals) in ESPN's play-by-play for 2026/27 gameweeks 1-12 with `scripts/fit-xg.mjs`; on
 * held-out matches (5-fold, grouped by match) its AUC is 0.75 and it is calibrated to within a point or two in
 * every probability band. Public models with richer inputs (defender positions, pass type) reach about
 * 0.78-0.80, so treat values as estimates. Penalties use the conventional fixed 0.76.
 *
 * Refit by running `node scripts/fit-xg.mjs` and pasting its output over WEIGHTS.
 */
const WEIGHTS = {
  intercept: -2.4757,
  angle: 1.5255,
  dist: -0.0898,
  logdist: 0.3179,
  header: -1.403,
  corner: 0.1386,
  setpiece: 0.5615,
  directfk: -0.654,
  fastbreak: 1.6571,
} as const;

export const PENALTY_XG = 0.76;

/** Pitch size used to turn Opta-style 0-100 coordinates into metres. */
const PITCH_LENGTH = 105;
const PITCH_WIDTH = 68;
const GOAL_WIDTH = 7.32;

/** Distance to the centre of the goal (m) and the angle the goal mouth subtends (radians) from a shot location. */
export function shotGeometry(x: number, y: number): { distance: number; angle: number } {
  const dx = ((100 - x) / 100) * PITCH_LENGTH;
  const dy = ((y - 50) / 100) * PITCH_WIDTH;
  const distance = Math.hypot(dx, dy);
  let angle = Math.atan2(GOAL_WIDTH * dx, dx * dx + dy * dy - (GOAL_WIDTH / 2) ** 2);
  if (angle < 0) angle += Math.PI;
  return { distance, angle };
}

export function estimateXg(shot: { x: number; y: number; bodyPart: ShotBodyPart; situation: ShotSituation }): number {
  if (shot.situation === "penalty") return PENALTY_XG;
  const { distance, angle } = shotGeometry(shot.x, shot.y);
  const z =
    WEIGHTS.intercept +
    WEIGHTS.angle * angle +
    WEIGHTS.dist * distance +
    WEIGHTS.logdist * Math.log(distance + 1) +
    (shot.bodyPart === "head" ? WEIGHTS.header : 0) +
    (shot.situation === "corner" ? WEIGHTS.corner : 0) +
    (shot.situation === "set-piece" ? WEIGHTS.setpiece : 0) +
    (shot.situation === "free-kick" ? WEIGHTS.directfk : 0) +
    (shot.situation === "fast-break" ? WEIGHTS.fastbreak : 0);
  return 1 / (1 + Math.exp(-z));
}
