import type { ShotBodyPart, ShotOutcome, ShotSituation } from "@/lib/data/types";

export const OUTCOME_LABEL: Record<ShotOutcome, string> = {
  goal: "Goal",
  saved: "Saved",
  "off-target": "Off target",
  blocked: "Blocked",
  woodwork: "Hit the woodwork",
};

export const SITUATION_LABEL: Record<ShotSituation, string> = {
  "open-play": "Open play",
  "fast-break": "Counter-attack",
  corner: "From a corner",
  "set-piece": "Set piece",
  "throw-in": "From a throw-in",
  "free-kick": "Direct free kick",
  penalty: "Penalty",
};

export const BODY_LABEL: Record<ShotBodyPart, string> = { "right-foot": "Right foot", "left-foot": "Left foot", head: "Header", other: "Other" };

/** ESPN's four shot-map categories. Woodwork counts as off target, as on ESPN. */
export type ShotKind = "goal" | "save" | "off" | "block";
export const kindOf = (o: ShotOutcome): ShotKind => (o === "goal" ? "goal" : o === "saved" ? "save" : o === "blocked" ? "block" : "off");
export const KIND_LABEL: Record<ShotKind, string> = { goal: "Goal", save: "Save", off: "Off target", block: "Block" };
