import teamMetaJson from "@/data/team-meta.json";
import stadiumsJson from "@/data/stadiums.json";
import rivalriesJson from "@/data/rivalries.json";
import glossaryJson from "@/data/stat-glossary.json";
import type { GlossaryEntry, Rivalry, Stadium, TeamMeta } from "./types";

export const TEAM_META: TeamMeta[] = teamMetaJson as TeamMeta[];
export const STADIUMS: Stadium[] = stadiumsJson as Stadium[];
export const RIVALRIES: Rivalry[] = rivalriesJson as Rivalry[];
export const GLOSSARY: Record<string, GlossaryEntry> = glossaryJson as Record<string, GlossaryEntry>;

const byFpl = new Map(TEAM_META.map((t) => [t.fplId, t]));
const byEspn = new Map(TEAM_META.map((t) => [t.espnId, t]));
const bySlug = new Map(TEAM_META.map((t) => [t.slug, t]));
const byAbbr = new Map(TEAM_META.map((t) => [t.abbr, t]));
const stadiumById = new Map(STADIUMS.map((s) => [s.id, s]));
const stadiumByClub = new Map(STADIUMS.map((s) => [s.club, s]));

export function teamMetaByFplId(id: number) {
  return byFpl.get(id) ?? null;
}
export function teamMetaByEspnId(id: string) {
  return byEspn.get(id) ?? null;
}
export function teamMetaBySlug(slug: string) {
  return bySlug.get(slug) ?? null;
}
export function teamMetaByAbbr(abbr: string) {
  return byAbbr.get(abbr.toUpperCase()) ?? null;
}
export function fplIdFromEspn(id: string): number | null {
  return byEspn.get(id)?.fplId ?? null;
}
export function stadiumForTeam(meta: TeamMeta | null | undefined): Stadium | null {
  if (!meta) return null;
  return stadiumById.get(meta.stadiumId) ?? stadiumByClub.get(meta.slug) ?? null;
}
export function stadiumById_(id: string) {
  return stadiumById.get(id) ?? null;
}
export function glossary(key: string): GlossaryEntry | null {
  return GLOSSARY[key] ?? null;
}
