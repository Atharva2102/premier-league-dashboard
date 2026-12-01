import type { Metadata } from "next";
import { Reveal } from "@/components/reveal";
import { ClubCard } from "@/components/cards/club-card";
import { getSeasonContext } from "@/lib/data/view";
import { teamLiteMap, toStandingLite } from "@/lib/lite";

export const metadata: Metadata = { title: "Clubs" };

export default async function ClubsPage() {
  const { teams, standings } = await getSeasonContext();
  const tl = teamLiteMap(teams);
  const ordered = standings.map((s) => ({ team: tl[s.teamId], standing: toStandingLite(s) })).filter((x) => x.team);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">All 20 clubs</h2>
          <p className="text-xs text-muted-foreground">Ordered by league position. Open a club for the aerial stadium fly-in, squad and season breakdown.</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {ordered.map(({ team, standing }, i) => (
          <Reveal key={team.id} index={i}>
            <ClubCard team={team} standing={standing} teams={tl} />
          </Reveal>
        ))}
      </div>
    </div>
  );
}
