/**
 * FPL has stopped publishing squad numbers, so they are joined in from ESPN's club rosters.
 * The two feeds share no player id, so players are matched by name within the same club.
 */

/** One ESPN roster entry. `jersey` is null for players ESPN lists without a number; `espnId` links ESPN's match data. */
export type RosterEntry = { name: string; jersey: number | null; espnId?: string };
export type NamedPlayer = {
  id: number;
  teamId: number;
  firstName: string;
  secondName: string;
  webName: string;
  knownName: string | null;
};

const FOLD: Record<string, string> = { ø: "o", đ: "d", ł: "l", ß: "ss", æ: "ae", œ: "oe", ı: "i", ð: "d", þ: "th" };

/** Lower-case, accent-free, punctuation-free name tokens ("Martin Ødegaard" → ["martin", "odegaard"]). */
export function nameTokens(name: string): string[] {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[øđłßæœıðþ]/g, (c) => FOLD[c] ?? c)
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

const isSubset = (small: string[], big: Set<string>) => small.length > 0 && small.every((t) => big.has(t));

/** FPL player id → shirt number (see matchRosterEntries). */
export function matchShirtNumbers(players: NamedPlayer[], rosters: Record<number, RosterEntry[]>): Record<number, number> {
  const out: Record<number, number> = {};
  for (const [id, entry] of Object.entries(matchRosterEntries(players, rosters))) if (entry.jersey !== null) out[Number(id)] = entry.jersey;
  return out;
}

/**
 * Returns FPL player id → the ESPN roster entry that is the same person. Passes run from strictest to loosest
 * and a roster entry is only ever claimed when exactly one unclaimed player fits it, so an ambiguous name stays
 * unmatched rather than getting somebody else's shirt (or shots).
 */
export function matchRosterEntries(players: NamedPlayer[], rosters: Record<number, RosterEntry[]>): Record<number, RosterEntry> {
  const out: Record<number, RosterEntry> = {};
  const byTeam = new Map<number, NamedPlayer[]>();
  for (const p of players) {
    const list = byTeam.get(p.teamId);
    if (list) list.push(p);
    else byTeam.set(p.teamId, [p]);
  }

  for (const [teamId, squad] of byTeam) {
    const roster = (rosters[teamId] ?? []).map((r) => ({ entry: r, tokens: nameTokens(r.name) }));
    if (!roster.length) continue;
    const candidates = squad.map((p) => {
      const full = nameTokens(`${p.firstName} ${p.secondName}`);
      const known = p.knownName ? nameTokens(p.knownName) : [];
      const web = nameTokens(p.webName);
      return { id: p.id, full, known, web, all: new Set([...full, ...known, ...web]), last: nameTokens(p.secondName).at(-1) };
    });
    const takenPlayers = new Set<number>();
    const takenRoster = new Set<number>();

    type Cand = (typeof candidates)[number];
    type Entry = (typeof roster)[number];
    const passes: ((c: Cand, r: Entry) => boolean)[] = [
      // Identical full or known name.
      // Compared without spaces so "Jay Dasilva" and "Jay Da Silva" agree.
      (c, r) => r.tokens.join("") === c.full.join("") || (c.known.length > 0 && r.tokens.join("") === c.known.join("")),
      // ESPN's shorter name is contained in FPL's long legal name ("Gabriel Magalhães" in "Gabriel dos Santos Magalhães").
      (c, r) => r.tokens.length >= 2 && isSubset(r.tokens, c.all),
      // FPL's name is contained in ESPN's longer one.
      (c, r) => c.full.length >= 2 && isSubset(c.full, new Set(r.tokens)),
      // Display name that also carries the surname ("Pedro Porro", "Igor Jesus").
      (c, r) => r.tokens.length >= 2 && isSubset(c.web, new Set(r.tokens)) && (c.web.length >= 2 || (c.last ? r.tokens.includes(c.last) : false)),
      // Single-name players on either side ("Richarlison", "Kepa"); only kept when one player in the squad fits.
      (c, r) => isSubset(c.web, new Set(r.tokens)) || (r.tokens.length === 1 && c.all.has(r.tokens[0])),
    ];

    for (const fits of passes) {
      const claims: [number, number][] = [];
      roster.forEach((r, ri) => {
        if (takenRoster.has(ri)) return;
        const hits = candidates.filter((c) => !takenPlayers.has(c.id) && fits(c, r));
        if (hits.length === 1) claims.push([ri, hits[0].id]);
      });
      // A player claimed by two roster entries in the same pass is ambiguous: skip them for this pass.
      const perPlayer = new Map<number, number>();
      for (const [, id] of claims) perPlayer.set(id, (perPlayer.get(id) ?? 0) + 1);
      for (const [ri, id] of claims) {
        if (perPlayer.get(id) !== 1) continue;
        out[id] = roster[ri].entry;
        takenRoster.add(ri);
        takenPlayers.add(id);
      }
    }
  }
  return out;
}
