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
import { EXPECTED_GOALS, SHOTS, SUMMARY_ROWS } from "./stat-groups";
import { MatchTabs } from "./match-tabs";
import { MatchStatsPanel } from "./match-stats-panel";
import { MomentumChart, type MomentumMarker } from "./momentum-chart";
import { LineupPitch, type LineupInfo } from "./lineup-pitch";

/**
 * Everything below the match header, in FotMob-style tabs. Overview: headline stats, momentum, shot map, goal frame,
 * xG race and timeline. Stats: every stat group with an All / 1st / 2nd switch and attacking zones. Line-ups: both
 * XIs on a pitch with the benches.
 */
export function MatchCentre({ fixture, match, summary, teams, lineupInfo = {} }: { fixture: FixtureLite; match: LiveMatch | null; summary: MatchSummary | null; teams: TeamLiteMap; lineupInfo?: Record<string, LineupInfo> }) {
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

  const analysis = summary?.analysis ?? null;
  const momentum = analysis?.momentum.length ? analysis : null;

  const overview = (
    <div className="grid gap-4 [grid-template-areas:'top'_'main'_'side'] xl:grid-cols-[minmax(0,1fr)_21rem] xl:grid-rows-[auto_1fr] xl:[grid-template-areas:'main_top'_'main_side']">
      <div className="flex min-w-0 flex-col gap-4 [grid-area:top]">
        {stats ? <SummaryStats rows={SUMMARY_ROWS} stats={stats} {...sides} /> : <BoxScoreCard summary={summary} {...sides} />}
        {stats ? <StatTable group={EXPECTED_GOALS} stats={stats} {...sides} /> : null}
        {info ? <p className="px-1 text-[11px] text-muted-foreground">{info}</p> : null}
      </div>

      <div className="flex min-w-0 flex-col gap-4 [grid-area:main]">
        {momentum ? (
          <SectionCard
            title={
              <StatTooltip glossary="momentum" showIcon>
                Momentum
              </StatTooltip>
            }
            description="Who was on top, minute by minute · our estimate from the Opta play-by-play"
          >
            <MomentumChart points={momentum.momentum} firstHalfLength={momentum.firstHalfLength} markers={momentumMarkers(summary!, momentum.firstHalfLength)} {...sides} />
          </SectionCard>
        ) : null}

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
      </div>

      <div className="flex min-w-0 flex-col gap-4 [grid-area:side]">
        <TimelineCard events={events} homeId={fixture.homeId} teams={teams} headline={summary?.headline} />
      </div>
    </div>
  );

  const lineups = summary?.lineups;
  const hasPitch = lineups && lineups.home.some((p) => p.starter) && lineups.away.some((p) => p.starter);

  return (
    <MatchTabs
      overview={overview}
      stats={stats ? <MatchStatsPanel stats={stats} analysis={analysis} {...sides} /> : null}
      lineups={
        hasPitch ? (
          <LineupPitch home={{ team: home, formation: summary!.formations.home, players: lineups.home }} away={{ team: away, formation: summary!.formations.away, players: lineups.away }} info={lineupInfo} />
        ) : summary?.lineups ? (
          <LineupsCard summary={summary} home={home} away={away} />
        ) : null
      }
    />
  );
}

/** Goals (incl. own goals, for the side that benefits) and red cards, on the momentum chart's minute axis. */
function momentumMarkers(summary: MatchSummary, firstHalfLength: number): MomentumMarker[] {
  const axis = (period: number, minute: number) => (period === 1 ? Math.min(minute, firstHalfLength) - 0.5 : firstHalfLength + Math.max(0, minute - 45) - 0.5);
  const out: MomentumMarker[] = [];
  for (const s of summary.shots?.shots ?? []) if (s.outcome === "goal") out.push({ minute: axis(s.period, s.minute), side: s.side, kind: "goal", label: `${s.minuteLabel} ${s.player}` });
  for (const o of summary.shots?.ownGoals ?? []) out.push({ minute: axis(o.period, o.minute), side: o.side, kind: "goal", label: `${o.minuteLabel} ${o.player} (own goal)` });
  for (const e of summary.events) {
    if (e.type !== "red" && e.type !== "second-yellow") continue;
    const side = e.espnTeamId === summary.home.espnId ? "home" : e.espnTeamId === summary.away.espnId ? "away" : null;
    if (!side) continue;
    // Labels look like "60'" or "45'+2'"; stoppage time stays in its half.
    const m = e.minute.match(/(\d+)'?(?:\+(\d+))?/);
    if (!m) continue;
    const base = Number(m[1]);
    const firstHalf = base <= 45;
    out.push({ minute: axis(firstHalf ? 1 : 2, base + Number(m[2] ?? 0)), side, kind: "red", label: `${e.minute} ${e.player?.name ?? "Red card"}` });
  }
  return out;
}
