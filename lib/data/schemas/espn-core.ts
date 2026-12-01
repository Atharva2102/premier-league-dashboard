import { z } from "zod";

/**
 * ESPN's "core" API (sports.core.api.espn.com). The site summary carries shot locations but no xG; the core API
 * carries Opta's xG / xGOT on every shot and ~170 team statistics per match. Every field is optional so a change
 * on ESPN's side degrades the match page instead of breaking it.
 */

const ref = z.object({ $ref: z.string() });
const named = z.object({ text: z.string().optional() });

export const EspnCorePlaySchema = z.object({
  id: z.string(),
  type: named.extend({ type: z.string().optional() }).optional(),
  text: z.string().optional(),
  period: z.object({ number: z.number().optional() }).optional(),
  clock: z.object({ value: z.number().optional(), displayValue: z.string().optional() }).optional(),
  team: ref.optional(),
  participants: z.array(z.object({ type: z.string().optional(), athlete: ref.optional() })).optional(),
  contactType: named.optional(),
  shotInfo: named.optional(),
  targetZone: named.optional(),
  statYardage: z.number().optional(),
  goalPositionY: z.number().optional(),
  goalPositionZ: z.number().optional(),
  fieldPositionX: z.number().optional(),
  fieldPositionY: z.number().optional(),
  expectedGoals: z.number().optional(),
  expectedGoalsOnTarget: z.number().optional(),
  penaltyKick: z.boolean().optional(),
  ownGoal: z.boolean().optional(),
});

export const EspnCorePlaysPageSchema = z.object({
  count: z.number().optional(),
  pageIndex: z.number().optional(),
  pageCount: z.number().optional(),
  items: z.array(z.unknown()).default([]),
});

export const EspnCoreTeamStatsSchema = z.object({
  splits: z.object({
    categories: z.array(
      z.object({
        name: z.string(),
        stats: z.array(z.object({ name: z.string(), displayName: z.string().optional(), value: z.number().nullable().optional(), displayValue: z.string().optional() })),
      }),
    ),
  }),
});

export type EspnCorePlay = z.infer<typeof EspnCorePlaySchema>;
export type EspnCoreTeamStats = z.infer<typeof EspnCoreTeamStatsSchema>;

/** Trailing numeric id of an ESPN $ref URL (".../teams/393?lang=en" → "393"). */
export function refId(r: { $ref: string } | undefined, kind: "teams" | "athletes"): string | null {
  return r?.$ref.match(new RegExp(`/${kind}/(\\d+)`))?.[1] ?? null;
}
