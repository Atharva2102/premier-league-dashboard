import type { Metadata } from "next";
import { SectionCard } from "@/components/section-card";
import { StandingsTable } from "@/components/standings-table";
import { PositionBump } from "@/components/charts/position-bump";
import { PointsLine } from "@/components/charts/points-line";
import { getChartSeries, getSeasonContext } from "@/lib/data/view";
import { teamLiteMap } from "@/lib/lite";
import { SEASON_LABEL } from "@/lib/constants";

export const metadata: Metadata = { title: "League Table" };

export default async function TablePage() {
  const [{ teams, standings }, charts] = await Promise.all([getSeasonContext(), getChartSeries()]);
  const tl = teamLiteMap(teams);
  return (
    <div className="flex flex-col gap-4">
      <SectionCard title={`${SEASON_LABEL} Premier League Table`} description="Computed from every completed fixture. Tie-breakers: points, goal difference, goals scored.">
        <StandingsTable rows={standings} teams={tl} />
      </SectionCard>
      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Position Evolution" description={`Table position after each of the ${charts.gameweeks} gameweeks played`}>
          <PositionBump series={charts.bump} />
        </SectionCard>
        <SectionCard title="Points Evolution" description="Cumulative points, gameweek by gameweek">
          <PointsLine series={charts.line} height={480} />
        </SectionCard>
      </div>
    </div>
  );
}
