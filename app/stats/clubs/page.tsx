import type { Metadata } from "next";
import { Suspense } from "react";
import { SectionCard } from "@/components/section-card";
import { StatBar } from "@/components/charts/stat-bar";
import { StatTooltip } from "@/components/tooltips/stat-tooltip";
import { ClubRankCard, ClubStatsTable, MatchStatsTable } from "@/components/club-stats-tables";
import { Skeleton } from "@/components/ui/skeleton";
import { getSeasonMatchSummaries, getSeasonMatches } from "@/lib/data";
import { getSeasonContext } from "@/lib/data/view";
import { clubAggregates, type ClubAggregate } from "@/lib/data/derive/leaders";
import { teamLiteMap, toStandingLite } from "@/lib/lite";
import { fmtNumber } from "@/lib/format";
import { SEASON_LABEL } from "@/lib/constants";

export const metadata: Metadata = { title: "Club Stats" };

const CHARTS: { key: keyof ClubAggregate; label: string; glossary: string; desc: boolean; decimals?: number }[] = [
  { key: "goals", label: "Goals scored", glossary: "goals", desc: true },
  { key: "conceded", label: "Goals conceded", glossary: "goalsConceded", desc: false },
  { key: "xG", label: "Expected goals", glossary: "xG", desc: true, decimals: 1 },
  { key: "xGA", label: "Expected goals conceded", glossary: "xGC", desc: false, decimals: 1 },
  { key: "cleanSheets", label: "Clean sheets", glossary: "cleanSheets", desc: true },
  { key: "yellowCards", label: "Yellow cards", glossary: "yellowCards", desc: true },
];

export default async function ClubStatsPage() {
  const { teams, players, fixtures, standings } = await getSeasonContext();
  const tl = teamLiteMap(teams);
  const aggs = clubAggregates(teams, players, fixtures);
  const standingOf = new Map(standings.map((s) => [s.teamId, s]));
  const rows = [...aggs].sort((a, b) => (standingOf.get(a.teamId)?.rank ?? 99) - (standingOf.get(b.teamId)?.rank ?? 99));
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {CHARTS.map((c) => (
          <ClubRankCard
            key={c.key}
            label={c.label}
            glossary={c.glossary}
            defaultDir={c.desc ? "desc" : "asc"}
            decimals={c.decimals ?? 0}
            values={aggs.map((a) => ({ teamId: a.teamId, value: Number(a[c.key]) }))}
            teams={tl}
          />
        ))}
      </div>

      <SectionCard title={`${SEASON_LABEL} club statistics`} description="Season totals aggregated from fixtures and player data. Use the arrows to sort; hover a header term for its definition.">
        <ClubStatsTable
          rows={rows.map((a) => {
            const s = standingOf.get(a.teamId);
            return { agg: a, standing: s ? toStandingLite(s) : null };
          })}
          teams={tl}
        />
      </SectionCard>

      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <BoxscoreSection />
      </Suspense>
    </div>
  );
}

type Box = { teamId: number; matches: number; possession: number; shots: number; onTarget: number; corners: number; fouls: number; attendanceHome: number; homeMatches: number };

/** Match-level stats (possession, shots, corners, fouls, attendance) aggregated from ESPN box scores. Slow on first load, then cached for an hour. */
async function BoxscoreSection() {
  const { teams } = await getSeasonContext();
  const tl = teamLiteMap(teams);
  let summaries: Awaited<ReturnType<typeof getSeasonMatchSummaries>> = [];
  let matches: Awaited<ReturnType<typeof getSeasonMatches>> = [];
  try {
    [summaries, matches] = await Promise.all([getSeasonMatchSummaries(), getSeasonMatches()]);
  } catch {
    summaries = [];
  }
  if (!summaries.length) {
    return (
      <SectionCard title="Match stats (ESPN box scores)">
        <p className="text-sm text-muted-foreground">Possession, shots and attendance will appear once ESPN box scores are available.</p>
      </SectionCard>
    );
  }
  const box = new Map<number, Box>();
  const get = (id: number) => {
    let b = box.get(id);
    if (!b) {
      b = { teamId: id, matches: 0, possession: 0, shots: 0, onTarget: 0, corners: 0, fouls: 0, attendanceHome: 0, homeMatches: 0 };
      box.set(id, b);
    }
    return b;
  };
  for (const s of summaries) {
    if (!s.stats) continue;
    for (const side of ["home", "away"] as const) {
      const st = s.stats[side];
      if (st.teamId === null) continue;
      const b = get(st.teamId);
      b.matches++;
      b.possession += st.possession ?? 0;
      b.shots += st.shots ?? 0;
      b.onTarget += st.shotsOnTarget ?? 0;
      b.corners += st.corners ?? 0;
      b.fouls += st.fouls ?? 0;
    }
  }
  for (const m of matches) {
    if (m.state !== "post" || m.home.teamId === null || !m.attendance) continue;
    const b = get(m.home.teamId);
    b.attendanceHome += m.attendance;
    b.homeMatches++;
  }
  const rows = [...box.values()].filter((b) => b.matches > 0).sort((a, b) => b.possession / b.matches - a.possession / a.matches);
  const att = [...rows].filter((b) => b.homeMatches > 0).sort((a, b) => b.attendanceHome / b.homeMatches - a.attendanceHome / a.homeMatches);
  return (
    <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
      <SectionCard title="Match stats" description={`Averages per match from ${summaries.length} ESPN box scores`}>
        <MatchStatsTable rows={rows.map(({ teamId, matches, possession, shots, onTarget, corners, fouls }) => ({ teamId, matches, possession, shots, onTarget, corners, fouls }))} teams={tl} />
      </SectionCard>
      <SectionCard title={<StatTooltip glossary="attendance">Average home attendance</StatTooltip>} description="From ESPN match reports">
        <StatBar
          rows={att
            .slice(0, 20)
            .map((b) => ({
              id: tl[b.teamId]?.abbr ?? String(b.teamId),
              label: tl[b.teamId]?.name ?? "",
              subtitle: `${b.homeMatches} home matches`,
              value: Math.round(b.attendanceHome / b.homeMatches),
              color: tl[b.teamId]?.chart ?? "#e90052",
              badge: tl[b.teamId]?.badge,
            }))}
          valueLabel="Avg attendance"
          height={520}
        />
        <div className="mt-2 text-[10px] text-muted-foreground">Highest: {att[0] ? `${tl[att[0].teamId]?.name} · ${fmtNumber(Math.round(att[0].attendanceHome / att[0].homeMatches))}` : "—"}</div>
      </SectionCard>
    </div>
  );
}
