import { z } from "zod";

const numStr = z.union([z.number(), z.string()]).transform((v) => (typeof v === "string" ? Number(v) : v));
const nullableNum = z.number().nullable().optional();

export const FplTeamSchema = z.object({
  id: z.number(),
  code: z.number(),
  name: z.string(),
  short_name: z.string(),
  // FPL has been known to blank these mid-season (strength was null on 16 Nov 2026).
  strength: z.number().nullable().optional(),
  strength_overall_home: z.number().nullable().default(0),
  strength_overall_away: z.number().nullable().default(0),
  strength_attack_home: z.number().nullable().default(0),
  strength_attack_away: z.number().nullable().default(0),
  strength_defence_home: z.number().nullable().default(0),
  strength_defence_away: z.number().nullable().default(0),
  pulse_id: z.number().optional(),
});

export const FplElementSchema = z.object({
  id: z.number(),
  code: z.number(),
  first_name: z.string(),
  second_name: z.string(),
  web_name: z.string(),
  known_name: z.string().nullable().optional(),
  team: z.number(),
  team_code: z.number(),
  element_type: z.number(),
  photo: z.string(),
  squad_number: z.number().nullable().optional(),
  status: z.string(),
  news: z.string().default(""),
  chance_of_playing_next_round: z.number().nullable().optional(),
  minutes: z.number(),
  starts: z.number().default(0),
  goals_scored: z.number(),
  assists: z.number(),
  clean_sheets: z.number(),
  goals_conceded: z.number(),
  own_goals: z.number(),
  penalties_saved: z.number(),
  penalties_missed: z.number(),
  yellow_cards: z.number(),
  red_cards: z.number(),
  saves: z.number(),
  bonus: z.number(),
  bps: z.number(),
  influence: numStr,
  creativity: numStr,
  threat: numStr,
  ict_index: numStr,
  clearances_blocks_interceptions: z.number().default(0),
  recoveries: z.number().default(0),
  tackles: z.number().default(0),
  defensive_contribution: z.number().default(0),
  expected_goals: numStr,
  expected_assists: numStr,
  expected_goal_involvements: numStr,
  expected_goals_conceded: numStr,
  expected_goals_per_90: z.number().default(0),
  expected_assists_per_90: z.number().default(0),
  now_cost: z.number(),
  selected_by_percent: numStr,
  form: numStr,
  points_per_game: numStr,
  total_points: z.number(),
  event_points: z.number().default(0),
  penalties_order: z.number().nullable().optional(),
  direct_freekicks_order: z.number().nullable().optional(),
  corners_and_indirect_freekicks_order: z.number().nullable().optional(),
  birth_date: z.string().nullable().optional(),
  region: z.number().nullable().optional(),
});

export const FplEventSchema = z.object({
  id: z.number(),
  name: z.string(),
  deadline_time: z.string(),
  finished: z.boolean(),
  data_checked: z.boolean(),
  is_previous: z.boolean(),
  is_current: z.boolean(),
  is_next: z.boolean(),
  average_entry_score: nullableNum,
  highest_score: nullableNum,
  most_selected: nullableNum,
  most_captained: nullableNum,
  most_transferred_in: nullableNum,
  top_element: nullableNum,
  top_element_info: z.object({ id: z.number(), points: z.number() }).nullable().optional(),
});

export const FplBootstrapSchema = z.object({
  events: z.array(FplEventSchema),
  teams: z.array(FplTeamSchema),
  elements: z.array(FplElementSchema),
  total_players: z.number().optional(),
});

export const FplFixtureStatSchema = z.object({
  identifier: z.string(),
  a: z.array(z.object({ value: z.number(), element: z.number() })),
  h: z.array(z.object({ value: z.number(), element: z.number() })),
});

export const FplFixtureSchema = z.object({
  id: z.number(),
  code: z.number(),
  event: z.number().nullable(),
  kickoff_time: z.string().nullable(),
  team_h: z.number(),
  team_a: z.number(),
  team_h_score: z.number().nullable(),
  team_a_score: z.number().nullable(),
  started: z.boolean().nullable().optional(),
  finished: z.boolean(),
  finished_provisional: z.boolean().optional(),
  minutes: z.number().default(0),
  team_h_difficulty: z.number().default(3),
  team_a_difficulty: z.number().default(3),
  stats: z.array(FplFixtureStatSchema).default([]),
});

export const FplFixturesSchema = z.array(FplFixtureSchema);

export const FplElementHistorySchema = z.object({
  element: z.number(),
  fixture: z.number(),
  opponent_team: z.number(),
  total_points: z.number(),
  was_home: z.boolean(),
  kickoff_time: z.string(),
  team_h_score: z.number().nullable(),
  team_a_score: z.number().nullable(),
  round: z.number(),
  minutes: z.number(),
  goals_scored: z.number(),
  assists: z.number(),
  clean_sheets: z.number(),
  goals_conceded: z.number(),
  own_goals: z.number(),
  penalties_saved: z.number(),
  penalties_missed: z.number(),
  yellow_cards: z.number(),
  red_cards: z.number(),
  saves: z.number(),
  bonus: z.number(),
  bps: z.number(),
  influence: numStr,
  creativity: numStr,
  threat: numStr,
  ict_index: numStr,
  expected_goals: numStr,
  expected_assists: numStr,
  expected_goal_involvements: numStr,
  expected_goals_conceded: numStr,
  tackles: z.number().default(0),
  recoveries: z.number().default(0),
  clearances_blocks_interceptions: z.number().default(0),
  defensive_contribution: z.number().default(0),
  starts: z.number().default(0),
  value: z.number().optional(),
  selected: z.number().optional(),
});

export const FplElementSummarySchema = z.object({
  history: z.array(FplElementHistorySchema),
  history_past: z
    .array(
      z.object({
        season_name: z.string(),
        total_points: z.number(),
        minutes: z.number(),
        goals_scored: z.number(),
        assists: z.number(),
        clean_sheets: z.number(),
        yellow_cards: z.number(),
        red_cards: z.number(),
        expected_goals: numStr.optional(),
        expected_assists: numStr.optional(),
      }),
    )
    .default([]),
  fixtures: z
    .array(
      z.object({
        id: z.number(),
        event: z.number().nullable(),
        kickoff_time: z.string().nullable(),
        team_h: z.number(),
        team_a: z.number(),
        is_home: z.boolean(),
        difficulty: z.number(),
      }),
    )
    .default([]),
});

export type FplBootstrap = z.infer<typeof FplBootstrapSchema>;
export type FplFixture = z.infer<typeof FplFixtureSchema>;
export type FplElementSummary = z.infer<typeof FplElementSummarySchema>;
