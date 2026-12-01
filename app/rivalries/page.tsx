import type { Metadata } from "next";
import { Reveal } from "@/components/reveal";
import { RivalryCard } from "@/components/cards/rivalry-card";
import { getSeasonContext } from "@/lib/data/view";
import { headToHead } from "@/lib/data/derive/h2h";
import { RIVALRIES } from "@/lib/data/teams";
import { teamLiteMap } from "@/lib/lite";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Rivalries & Derbies" };

export default async function RivalriesPage() {
  const { teams, fixtures } = await getSeasonContext();
  const tl = teamLiteMap(teams);
  const bySlug = new Map(teams.map((t) => [t.slug, t]));
  const items = [...RIVALRIES]
    .sort((x, y) => y.heat - x.heat)
    .map((r) => {
      const A = bySlug.get(r.teams[0]);
      const B = bySlug.get(r.teams[1]);
      if (!A || !B) return null;
      const h = headToHead(A.id, B.id, fixtures);
      return {
        r,
        a: tl[A.id],
        b: tl[B.id],
        season: { aWins: h.aWins, bWins: h.bWins, draws: h.draws, played: h.aWins + h.bWins + h.draws, next: h.nextMeeting ? fmtDate(h.nextMeeting.kickoff) : null },
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-extrabold tracking-tight">The fixtures that matter most</h2>
        <p className="text-xs text-muted-foreground">Eleven Premier League rivalries with the history, the defining matches and this season&apos;s results. Flames rate the heat.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {items.map(({ r, a, b, season }, i) => (
          <Reveal key={r.id} index={i}>
            <RivalryCard rivalry={r} a={a} b={b} season={season} href={`/rivalries/${r.id}`} />
          </Reveal>
        ))}
      </div>
    </div>
  );
}
