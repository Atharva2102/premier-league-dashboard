import type { Metadata } from "next";
import { Suspense } from "react";
import { SectionCard } from "@/components/section-card";
import { Leaderboards, type Board } from "@/components/leaderboards";
import { PlayerHoverCard } from "@/components/tooltips/player-hover-card";
import { StatTooltip } from "@/components/tooltips/stat-tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { getSeasonContext } from "@/lib/data/view";
import { leaders, PLAYER_STATS, setPieceDuties, type PlayerStatKey } from "@/lib/data/derive/leaders";
import { teamLiteMap, toPlayerLite } from "@/lib/lite";
import { SEASON_LABEL } from "@/lib/constants";

export const metadata: Metadata = { title: "Player Stats" };

const GROUP: Record<PlayerStatKey, Board["group"]> = {
  goals: "Attack",
  assists: "Attack",
  goalInvolvements: "Attack",
  xG: "Attack",
  xA: "Attack",
  xGI: "Attack",
  xGDelta: "Attack",
  cleanSheets: "Defence",
  saves: "Defence",
  penaltiesSaved: "Defence",
  xGC: "Defence",
  goalsConceded: "Defence",
  tackles: "Defence",
  cbi: "Defence",
  recoveries: "Defence",
  defensiveContribution: "Defence",
  yellowCards: "Discipline",
  redCards: "Discipline",
  ownGoals: "Discipline",
  bonus: "FPL",
  bps: "FPL",
  ictIndex: "FPL",
  minutes: "FPL",
  totalPoints: "FPL",
  selectedBy: "FPL",
  price: "FPL",
};

export default function PlayerStatsPage({ searchParams }: PageProps<"/stats/players">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Stats searchParams={searchParams} />
    </Suspense>
  );
}

async function Stats({ searchParams }: { searchParams: PageProps<"/stats/players">["searchParams"] }) {
  const sp = await searchParams;
  const tab = Array.isArray(sp.tab) ? sp.tab[0] : sp.tab;
  const { teams, players } = await getSeasonContext();
  const tl = teamLiteMap(teams);
  const boards: Board[] = PLAYER_STATS.map((s) => ({
    key: s.key,
    label: s.label,
    short: s.short,
    glossary: s.glossary,
    decimals: s.decimals,
    group: GROUP[s.key],
    rows: leaders(players, s.key, { limit: 25 }).map((r) => ({ rank: r.rank, value: r.value, player: toPlayerLite(r.player) })),
  }));
  const duties = setPieceDuties(teams, players);
  return (
    <div className="flex flex-col gap-4">
      <SectionCard title={`${SEASON_LABEL} Player leaderboards`} description="Official Premier League season totals via the Fantasy Premier League feed. Hover any header for the definition.">
        <Leaderboards boards={boards} teams={tl} initialKey={tab} />
      </SectionCard>
      <SectionCard title="Set-piece takers" description="First-choice takers for every club, with deputies">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                <th className="py-2 text-left">Club</th>
                <th className="px-2 py-2 text-left">
                  <StatTooltip glossary="penaltyTaker">Penalties</StatTooltip>
                </th>
                <th className="px-2 py-2 text-left">
                  <StatTooltip glossary="freeKickTaker">Direct free kicks</StatTooltip>
                </th>
                <th className="px-2 py-2 text-left">
                  <StatTooltip glossary="cornerTaker">Corners &amp; indirect</StatTooltip>
                </th>
              </tr>
            </thead>
            <tbody>
              {duties.map((d) => {
                const t = tl[d.teamId];
                const cell = (list: typeof d.penalties) => (
                  <span className="flex flex-wrap gap-x-2 gap-y-0.5">
                    {list.map((p, i) => (
                      <PlayerHoverCard key={p.id} player={toPlayerLite(p)} team={t} className={i === 0 ? "font-bold" : "font-normal text-muted-foreground"}>
                        {p.webName}
                      </PlayerHoverCard>
                    ))}
                    {!list.length ? <span className="text-muted-foreground">—</span> : null}
                  </span>
                );
                return (
                  <tr key={d.teamId} className="border-t border-border/60 hover:bg-muted/40">
                    <td className="py-2">
                      <span className="inline-flex items-center gap-2 font-semibold">
                        {t ? <img src={t.badge} alt="" className="size-5" /> : null}
                        {t?.shortName}
                      </span>
                    </td>
                    <td className="px-2 py-2">{cell(d.penalties)}</td>
                    <td className="px-2 py-2">{cell(d.freeKicks)}</td>
                    <td className="px-2 py-2">{cell(d.corners)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
