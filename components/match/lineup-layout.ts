import type { LineupPlayer } from "@/lib/data/types";

/**
 * Turns ESPN's starters into pitch rows for drawing a line-up: goalkeeper first, then each line of the formation,
 * each row ordered from the team's left to its right.
 *
 * ESPN gives every starter a position abbreviation (G, LB, CD-L, CD-R, RB, LM, RM, AM-L, AM, AM-R, F, ...) and the
 * formation ("4-2-3-1"). The same abbreviation can mean different lines in different shapes (LM/RM are the double
 * pivot in a 4-2-3-1 but wide midfielders in a 4-4-2), so players are sorted from deepest to most advanced and then
 * cut into rows by the formation's numbers, rather than mapped to a line one by one.
 */

const DEPTH: Record<string, number> = {
  G: 0, GK: 0,
  SW: 1, CD: 1, "CD-L": 1, "CD-R": 1, CB: 1, LB: 1.1, RB: 1.1,
  LWB: 1.6, RWB: 1.6,
  DM: 2, "DM-L": 2, "DM-R": 2, CDM: 2,
  LM: 3, RM: 3, CM: 3, "CM-L": 3, "CM-R": 3, M: 3,
  AM: 4, "AM-L": 4, "AM-R": 4, CAM: 4, LW: 4.2, RW: 4.2,
  F: 5, CF: 5, "CF-L": 5, "CF-R": 5, ST: 5, S: 5,
};

/** -1 is the team's left touchline, 1 its right. */
function lateral(pos: string): number {
  if (/^(LB|LWB|LW|LM)$/.test(pos)) return -1;
  if (/^(RB|RWB|RW|RM)$/.test(pos)) return 1;
  if (pos.endsWith("-L")) return -0.5;
  if (pos.endsWith("-R")) return 0.5;
  return 0;
}

const depthOf = (p: LineupPlayer) => DEPTH[p.position ?? ""] ?? 3;

export function pitchLayout(players: LineupPlayer[], formation: string | null): LineupPlayer[][] {
  const starters = players.filter((p) => p.starter);
  if (!starters.length) return [];
  const byDepth = [...starters].sort((a, b) => depthOf(a) - depthOf(b) || a.formationPlace - b.formationPlace);
  const keeper = byDepth[0] && depthOf(byDepth[0]) === 0 ? byDepth[0] : null;
  const outfield = keeper ? byDepth.slice(1) : byDepth;

  const lines = (formation ?? "").split("-").map(Number).filter((n) => Number.isInteger(n) && n > 0);
  let rows: LineupPlayer[][];
  if (lines.reduce((a, n) => a + n, 0) === outfield.length) {
    let i = 0;
    rows = lines.map((n) => outfield.slice(i, (i += n)));
  } else {
    // Formation missing or not matching the starters (e.g. a red card before kick-off): group by depth instead.
    const groups = new Map<number, LineupPlayer[]>();
    for (const p of outfield) groups.set(Math.floor(depthOf(p)), [...(groups.get(Math.floor(depthOf(p))) ?? []), p]);
    rows = [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([, g]) => g);
  }
  const ordered = rows.map((r) => [...r].sort((a, b) => lateral(a.position ?? "") - lateral(b.position ?? "") || a.formationPlace - b.formationPlace));
  return keeper ? [[keeper], ...ordered] : ordered;
}
