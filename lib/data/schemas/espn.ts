import { z } from "zod";

const loose = z.object({}).loose();

export const EspnTeamRefSchema = z.object({
  id: z.string(),
  displayName: z.string().optional(),
  shortDisplayName: z.string().optional(),
  name: z.string().optional(),
  abbreviation: z.string().optional(),
  logo: z.string().optional(),
  logos: z.array(z.object({ href: z.string() })).optional(),
  color: z.string().optional(),
  alternateColor: z.string().optional(),
});

export const EspnStatusSchema = z.object({
  clock: z.number().optional(),
  displayClock: z.string().optional(),
  period: z.number().optional(),
  type: z.object({
    id: z.string().optional(),
    name: z.string().optional(),
    state: z.enum(["pre", "in", "post"]).catch("pre"),
    completed: z.boolean().optional(),
    description: z.string().optional(),
    detail: z.string().optional(),
    shortDetail: z.string().optional(),
  }),
});

export const EspnCompetitorSchema = z.object({
  id: z.string(),
  homeAway: z.enum(["home", "away"]),
  winner: z.boolean().optional(),
  score: z.union([z.string(), z.number()]).optional(),
  form: z.string().optional(),
  team: EspnTeamRefSchema,
  statistics: z.array(z.object({ name: z.string(), displayValue: z.string().optional(), value: z.number().optional() })).optional(),
  records: z.array(loose).optional(),
});

export const EspnAthleteSchema = z.object({
  id: z.string().optional(),
  displayName: z.string().optional(),
  shortName: z.string().optional(),
  fullName: z.string().optional(),
  jersey: z.string().optional(),
  position: z.string().optional(),
});

export const EspnDetailSchema = z.object({
  type: z.object({ id: z.string().optional(), text: z.string().optional() }).optional(),
  clock: z.object({ value: z.number().optional(), displayValue: z.string().optional() }).optional(),
  team: z.object({ id: z.string() }).optional(),
  scoreValue: z.number().optional(),
  scoringPlay: z.boolean().optional(),
  redCard: z.boolean().optional(),
  yellowCard: z.boolean().optional(),
  penaltyKick: z.boolean().optional(),
  ownGoal: z.boolean().optional(),
  shootout: z.boolean().optional(),
  athletesInvolved: z.array(EspnAthleteSchema).optional(),
});

export const EspnCompetitionSchema = z.object({
  id: z.string(),
  date: z.string(),
  attendance: z.number().optional(),
  status: EspnStatusSchema.optional(),
  venue: z
    .object({
      id: z.string().optional(),
      fullName: z.string().optional(),
      address: z.object({ city: z.string().optional(), country: z.string().optional() }).optional(),
    })
    .optional(),
  competitors: z.array(EspnCompetitorSchema),
  details: z.array(EspnDetailSchema).optional(),
});

export const EspnEventSchema = z.object({
  id: z.string(),
  date: z.string(),
  name: z.string().optional(),
  shortName: z.string().optional(),
  status: EspnStatusSchema,
  competitions: z.array(EspnCompetitionSchema),
});

export const EspnScoreboardSchema = z.object({
  events: z.array(EspnEventSchema).default([]),
  day: z.object({ date: z.string().optional() }).optional(),
});

export const EspnStandingsSchema = z.object({
  children: z
    .array(
      z.object({
        standings: z.object({
          entries: z.array(
            z.object({
              team: EspnTeamRefSchema,
              stats: z.array(z.object({ name: z.string(), displayValue: z.string().optional(), value: z.number().optional() })),
            }),
          ),
        }),
      }),
    )
    .default([]),
});

export const EspnTeamsSchema = z.object({
  sports: z.array(
    z.object({
      leagues: z.array(
        z.object({
          teams: z.array(z.object({ team: EspnTeamRefSchema })),
        }),
      ),
    }),
  ),
});

export const EspnRosterSchema = z.object({
  athletes: z
    .array(
      z.object({
        id: z.string(),
        displayName: z.string(),
        shortName: z.string().optional(),
        jersey: z.string().optional(),
        age: z.number().optional(),
        position: z.object({ name: z.string().optional(), abbreviation: z.string().optional() }).optional(),
        citizenship: z.string().optional(),
        flag: z.object({ href: z.string().optional(), alt: z.string().optional() }).optional(),
      }),
    )
    .default([]),
  coach: z.array(z.object({ firstName: z.string().optional(), lastName: z.string().optional() })).optional(),
});

export const EspnCommentaryItemSchema = z.object({
  sequence: z.number().optional(),
  text: z.string().optional(),
  play: z
    .object({
      id: z.string().optional(),
      type: z.object({ text: z.string().optional() }).optional(),
      text: z.string().optional(),
      period: z.object({ number: z.number().optional() }).optional(),
      clock: z.object({ value: z.number().optional(), displayValue: z.string().optional() }).optional(),
      team: z.object({ displayName: z.string().optional() }).optional(),
      participants: z.array(z.object({ athlete: z.object({ displayName: z.string().optional() }).optional() })).optional(),
      fieldPositionX: z.number().optional(),
      fieldPositionY: z.number().optional(),
      goalPositionY: z.number().optional(),
    })
    .optional(),
});


export const EspnSummarySchema = z.object({
  header: z.object({
    id: z.string(),
    competitions: z.array(
      z.object({
        id: z.string(),
        date: z.string(),
        status: EspnStatusSchema.optional(),
        competitors: z.array(
          z.object({
            id: z.string(),
            homeAway: z.enum(["home", "away"]),
            score: z.union([z.string(), z.number()]).optional(),
            winner: z.boolean().optional(),
            team: EspnTeamRefSchema,
          }),
        ),
        details: z.array(EspnDetailSchema).optional(),
      }),
    ),
  }),
  boxscore: z
    .object({
      teams: z
        .array(
          z.object({
            team: EspnTeamRefSchema,
            statistics: z.array(z.object({ name: z.string(), displayValue: z.string().optional(), value: z.number().optional() })).optional(),
          }),
        )
        .optional(),
      form: z.array(loose).optional(),
    })
    .optional(),
  gameInfo: z
    .object({
      venue: z
        .object({
          fullName: z.string().optional(),
          address: z.object({ city: z.string().optional(), country: z.string().optional() }).optional(),
        })
        .optional(),
      attendance: z.number().optional(),
      officials: z.array(z.object({ fullName: z.string().optional(), displayName: z.string().optional(), position: z.object({ name: z.string().optional() }).optional() })).optional(),
    })
    .optional(),
  rosters: z
    .array(
      z.object({
        homeAway: z.enum(["home", "away"]),
        team: EspnTeamRefSchema,
        formation: z.string().optional(),
        roster: z
          .array(
            z.object({
              starter: z.boolean().optional(),
              jersey: z.string().optional(),
              position: z.object({ abbreviation: z.string().optional(), name: z.string().optional() }).optional(),
              subbedIn: z.union([z.boolean(), z.object({}).loose()]).optional(),
              subbedOut: z.union([z.boolean(), z.object({}).loose()]).optional(),
              athlete: z.object({ id: z.string().optional(), displayName: z.string().optional(), shortName: z.string().optional() }).optional(),
              // Opta formation slot (1 = goalkeeper; 0 = bench). Used to draw the line-up on a pitch.
              formationPlace: z.coerce.number().optional().catch(undefined),
              stats: z.array(z.object({ name: z.string(), value: z.number().nullable().optional() })).optional().catch(undefined),
              // Goals, cards and substitutions involving this player, with the match clock.
              plays: z
                .array(
                  z.object({
                    clock: z.object({ displayValue: z.string().optional(), value: z.number().optional() }).optional(),
                    substitution: z.boolean().optional(),
                    didScore: z.boolean().optional(),
                    didAssist: z.boolean().optional(),
                    yellowCard: z.boolean().optional(),
                    redCard: z.boolean().optional(),
                    ownGoal: z.boolean().optional(),
                    penaltyKick: z.boolean().optional(),
                  }),
                )
                .optional()
                .catch(undefined),
            }),
          )
          .optional(),
      }),
    )
    .optional(),
  keyEvents: z.array(loose).optional(),
  // Play-by-play; the source of shot locations. A malformed feed drops the shot map, not the whole summary.
  commentary: z.array(EspnCommentaryItemSchema).optional().catch(undefined),
  article: z.object({ headline: z.string().optional() }).optional(),
});
export type EspnCommentaryItem = z.infer<typeof EspnCommentaryItemSchema>;

export type EspnScoreboard = z.infer<typeof EspnScoreboardSchema>;
export type EspnEvent = z.infer<typeof EspnEventSchema>;
export type EspnSummary = z.infer<typeof EspnSummarySchema>;
export type EspnDetail = z.infer<typeof EspnDetailSchema>;
