import { SectionCard } from "@/components/section-card";
import { XgRace } from "@/components/charts/xg-race";
import { StatTooltip } from "@/components/tooltips/stat-tooltip";
import { BoxScoreCard, LineupsCard, TimelineCard } from "@/components/match-sheet";
import type { LiveMatch, MatchSummary } from "@/lib/data/types";
import type { FixtureLite, TeamLiteMap } from "@/lib/lite";
import { matchColors } from "@/lib/colors";
import { fmtNumber } from "@/lib/format";
import { ShotExplorer } from "./shot-explorer";
import { GoalFrame } from "./goal-frame";
import { StatTable, StatTableBody, SummaryStats, statRows } from "./stat-rows";
import { ATTACK, DEFENCE, DISCIPLINE, DUELS, EXPECTED_GOALS, GOALKEEPING, PASSES, SHOTS, SUMMARY_ROWS } from "./stat-groups";

/**
 * Everything below the match header, laid out like ESPN's match page: on wide screens a main column (shot map,
 * goal frame, xG race, attack and passing) beside a stat column; on phones the headline stats come first.
 */
export function MatchCentre({ fixture, match, summary, teams }: { fixture: FixtureLite; match: LiveMatch | null; summary: MatchSummary | null; teams: TeamLiteMap }) {
  const home = teams[fixture.homeId];
  const away = teams[fixture.awayId];
  const colors = matchColors(home, away);
  const events = summary?.events?.length ? summary.events : (match?.events ?? []);
  const stats = summary?.teamStats ?? null;
  const shots = summary?.shots?.shots.length ? summary.shots : null;
  const sides = { home, away, colors };
  const info = summary ? [summary.referee ? `Referee ${summary.referee}` : null, summary.attendance ? `Attendance ${fmtNumber(summary.attendance)}` : null].filter(Boolean).join(" · ") : "";
  const opta = shots?.source === "opta";
  const xgWord = (
    <StatTooltip glossary="matchXg" showIcon>
      {opta ? "xG" : "estimated xG"}
    </StatTooltip>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 [grid-template-areas:'top'_'main'_'side'] xl:grid-cols-[minmax(0,1fr)_21rem] xl:grid-rows-[auto_1fr] xl:[grid-template-areas:'main_top'_'main_side']">
        <div className="flex min-w-0 flex-col gap-4 [grid-area:top]">
          {stats ? <SummaryStats rows={SUMMARY_ROWS} stats={stats} {...sides} /> : <BoxScoreCard summary={summary} {...sides} />}
          {stats ? <StatTable group={EXPECTED_GOALS} stats={stats} {...sides} /> : null}
          {info ? <p className="px-1 text-[11px] text-muted-foreground">{info}</p> : null}
        </div>

        <div className="flex min-w-0 flex-col gap-4 [grid-area:main]">
          {shots ? (
            <SectionCard title="Shot map" description={<>Click a shot for details · {opta ? "xG and xGOT from Opta via ESPN" : xgWord}</>}>
              <ShotExplorer data={shots} {...sides} />
            </SectionCard>
          ) : summary && summary.state !== "pre" ? (
            <SectionCard title="Shot map">
              <p className="text-sm text-muted-foreground">Shot locations appear here once the first attempt of the match is logged.</p>
            </SectionCard>
          ) : null}

          {shots ? (
            <SectionCard title="Shots" description="Where each attempt reached the goal" contentClassName="px-0">
              <div className="px-4">
                <GoalFrame data={shots} {...sides} />
              </div>
              {stats ? (
                <div className="mt-3 border-t border-border/60 pt-3">
                  <StatTableBody rows={statRows(SHOTS, stats)} stats={stats} {...sides} />
                </div>
              ) : null}
            </SectionCard>
          ) : null}

          {shots ? (
            <SectionCard title="xG race" description={<>Running total of {xgWord} through the match; dots are goals</>}>
              <XgRace data={shots} {...sides} />
            </SectionCard>
          ) : null}

          {stats ? (
            <div className="grid gap-4 md:grid-cols-2">
              <StatTable group={ATTACK} stats={stats} {...sides} />
              <StatTable group={PASSES} stats={stats} {...sides} />
            </div>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-col gap-4 [grid-area:side]">
          <TimelineCard events={events} homeId={fixture.homeId} teams={teams} headline={summary?.headline} />
          {stats ? (
            <>
              <StatTable group={GOALKEEPING} stats={stats} {...sides} />
              <StatTable group={DEFENCE} stats={stats} {...sides} />
              <StatTable group={DUELS} stats={stats} {...sides} />
              <StatTable group={DISCIPLINE} stats={stats} {...sides} />
            </>
          ) : null}
        </div>
      </div>

      {summary?.lineups ? <LineupsCard summary={summary} home={home} away={away} /> : null}
    </div>
  );
}
