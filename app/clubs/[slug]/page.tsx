import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Activity, Flag, Goal, Shield, ShieldAlert, Target, Trophy, Wallet } from "lucide-react";
import { ClubHero } from "@/components/club-hero";
import { StatTile } from "@/components/stat-tile";
import { SectionCard } from "@/components/section-card";
import { FormPills } from "@/components/form-pills";
import { MatchCard } from "@/components/cards/match-card";
import { Reveal } from "@/components/reveal";
import { PlayerCard } from "@/components/cards/player-card";
import { PlayerPhoto } from "@/components/media/player-photo";
import { PlayerHoverCard } from "@/components/tooltips/player-hover-card";
import { StatTooltip } from "@/components/tooltips/stat-tooltip";
import { getSeasonContext } from "@/lib/data/view";
import { getClubSeasonShots } from "@/lib/data/season-shots";
import { SeasonShotMap } from "@/components/match/season-shot-map";
import { Skeleton } from "@/components/ui/skeleton";
import { readableOn } from "@/lib/colors";
import { clubAggregates, setPieceDuties } from "@/lib/data/derive/leaders";
import { streaksFor } from "@/lib/data/derive/standings";
import { TEAM_META, stadiumForTeam, teamMetaBySlug } from "@/lib/data/teams";
import { teamLiteMap, toFixtureLite, toPlayerLite } from "@/lib/lite";
import { fmtNumber, ordinal } from "@/lib/format";
import { SEASON_LABEL } from "@/lib/constants";
import { commonsThumb } from "@/lib/data/images";

export function generateStaticParams() {
  return TEAM_META.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/clubs/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const meta = teamMetaBySlug(slug);
  if (!meta) return { title: "Club" };
  return {
    title: meta.name,
    description: `${meta.name} in the ${SEASON_LABEL} Premier League: league position, form and streaks, fixtures, squad, set-piece takers and an aerial tour of the stadium.`,
  };
}

const STREAK_LABEL: Record<string, string> = {
  W: "wins in a row",
  D: "draws in a row",
  L: "defeats in a row",
  unbeaten: "unbeaten",
  winless: "without a win",
  scoring: "scoring in every match",
  cleanSheet: "clean sheets in a row",
};

export default async function ClubPage({ params }: PageProps<"/clubs/[slug]">) {
  const { slug } = await params;
  const { teams, players, fixtures, standings } = await getSeasonContext();
  const team = teams.find((t) => t.slug === slug);
  if (!team) notFound();
  const tl = teamLiteMap(teams);
  const lite = tl[team.id];
  const standing = standings.find((s) => s.teamId === team.id) ?? null;
  const stadium = stadiumForTeam(team);
  const agg = clubAggregates(teams, players, fixtures).find((a) => a.teamId === team.id)!;
  const streaks = streaksFor(team.id, fixtures);
  const squad = players.filter((p) => p.teamId === team.id).sort((a, b) => b.minutes - a.minutes);
  const results = fixtures
    .filter((f) => f.finished && (f.homeId === team.id || f.awayId === team.id))
    .slice(-5)
    .reverse();
  const upcoming = fixtures.filter((f) => !f.finished && (f.homeId === team.id || f.awayId === team.id)).slice(0, 3);
  const duties = setPieceDuties(teams, players).find((d) => d.teamId === team.id)!;
  const topScorer = agg.topScorerId ? players.find((p) => p.id === agg.topScorerId) : undefined;
  const topAssister = agg.topAssisterId ? players.find((p) => p.id === agg.topAssisterId) : undefined;
  const positions = ["GKP", "DEF", "MID", "FWD"] as const;
  const POS_NAME = {
    GKP: "Goalkeepers",
    DEF: "Defenders",
    MID: "Midfielders",
    FWD: "Forwards",
  };

  return (
    <div className="flex flex-col gap-4">
      <ClubHero team={lite} stadium={stadium} rank={standing?.rank ?? null} points={standing?.points ?? null} played={standing?.played ?? null} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="League position"
          value={standing?.rank ?? 0}
          icon={<Trophy />}
          caption={
            standing
              ? `${standing.points} pts · W${standing.won} D${standing.drawn} L${standing.lost} · ${standing.rankChange > 0 ? `up ${standing.rankChange}` : standing.rankChange < 0 ? `down ${-standing.rankChange}` : "no change"} since last GW`
              : "—"
          }
          href="/table"
          accent={team.primary}
        />
        <StatTile
          label="Goals scored"
          value={agg.goals}
          icon={<Goal />}
          glossary="goals"
          delta={{ value: agg.goals - agg.xG, label: "vs xG", decimals: 1 }}
          caption={`${agg.xG.toFixed(1)} xG · ${agg.goalsPerGame} per game · ${agg.homeGoals} home / ${agg.awayGoals} away`}
        />
        <StatTile
          label="Goals conceded"
          value={agg.conceded}
          icon={<Shield />}
          glossary="goalsConceded"
          delta={{
            value: agg.conceded - agg.xGA,
            label: "vs xGC",
            decimals: 1,
            invert: true,
          }}
          caption={`${agg.cleanSheets} clean sheets · ${agg.concededPerGame} per game`}
        />
        <StatTile
          label="Discipline"
          value={agg.yellowCards + agg.redCards}
          suffix=" cards"
          icon={<ShieldAlert />}
          glossary="yellowCards"
          caption={`${agg.yellowCards} yellow · ${agg.redCards} red · ${agg.penaltiesMissed} penalties missed`}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col gap-4">
          <SectionCard title="Form & momentum" description="Last five results, current runs and season-long streaks">
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-3">
                {standing ? <FormPills form={standing.form} teams={tl} size="md" /> : null}
                <span className="text-xs text-muted-foreground">
                  {standing ? `${standing.form.reduce((a, r) => a + (r.result === "W" ? 3 : r.result === "D" ? 1 : 0), 0)} points from the last ${standing.form.length}` : ""}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {streaks.current.map((s) => (
                  <span key={s.type} className="rounded-md bg-muted/60 px-2 py-1 text-xs font-semibold">
                    {s.length} {STREAK_LABEL[s.type]}
                  </span>
                ))}
                {!streaks.current.length ? <span className="text-xs text-muted-foreground">No active streak.</span> : null}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                <Mini label="Longest win run" value={streaks.longestWin} />
                <Mini label="Longest unbeaten" value={streaks.longestUnbeaten} />
                <Mini label="Failed to score" value={agg.failedToScore} />
                <Mini label="Squad value" value={`£${agg.squadValue.toFixed(1)}m`} />
              </div>
              {standing ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                        <th className="py-1 text-left">Split</th>
                        <th className="px-2 py-1 text-right">P</th>
                        <th className="px-2 py-1 text-right">W</th>
                        <th className="px-2 py-1 text-right">D</th>
                        <th className="px-2 py-1 text-right">L</th>
                        <th className="px-2 py-1 text-right">GF</th>
                        <th className="px-2 py-1 text-right">GA</th>
                        <th className="px-2 py-1 text-right">Pts</th>
                        <th className="px-2 py-1 text-right">
                          <StatTooltip glossary="ppg">PPG</StatTooltip>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {(["home", "away"] as const).map((k) => {
                        const s = standing[k];
                        return (
                          <tr key={k} className="border-t border-border/60">
                            <td className="py-1.5 font-semibold capitalize">{k}</td>
                            <td className="px-2 py-1.5 text-right tabular">{s.played}</td>
                            <td className="px-2 py-1.5 text-right tabular">{s.won}</td>
                            <td className="px-2 py-1.5 text-right tabular">{s.drawn}</td>
                            <td className="px-2 py-1.5 text-right tabular">{s.lost}</td>
                            <td className="px-2 py-1.5 text-right tabular">{s.gf}</td>
                            <td className="px-2 py-1.5 text-right tabular">{s.ga}</td>
                            <td className="px-2 py-1.5 text-right font-bold tabular">{s.points}</td>
                            <td className="px-2 py-1.5 text-right tabular">{s.played ? (s.points / s.played).toFixed(2) : "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </div>
          </SectionCard>

          <SectionCard title="Key players" className="flex-1">
            <div className="flex flex-col gap-2 text-sm">
              <Leader label="Top scorer" player={topScorer ? toPlayerLite(topScorer) : null} value={topScorer ? `${topScorer.goals} G` : "—"} team={lite} />
              <Leader label="Top assister" player={topAssister ? toPlayerLite(topAssister) : null} value={topAssister ? `${topAssister.assists} A` : "—"} team={lite} />
              <Leader label="Most minutes" player={squad[0] ? toPlayerLite(squad[0]) : null} value={squad[0] ? `${fmtNumber(squad[0].minutes)} min` : "—"} team={lite} />
              {(() => {
                const gk = [...squad].filter((p) => p.position === "GKP").sort((a, b) => b.minutes - a.minutes)[0];
                return <Leader label="No. 1 keeper" player={gk ? toPlayerLite(gk) : null} value={gk ? `${gk.cleanSheets} CS · ${gk.saves} SV` : "—"} team={lite} />;
              })()}
            </div>
          </SectionCard>
        </div>

        <SectionCard title="Fixtures & results" href={`/fixtures`} hrefLabel="All fixtures">
          <div className="flex flex-col gap-3">
            {upcoming.length ? (
              <div className="flex flex-col gap-1.5">
                <div className="text-[10px] font-bold tracking-wide text-muted-foreground uppercase">Up next</div>
                {upcoming.map((f) => (
                  <MatchCard key={f.id} fixture={toFixtureLite(f)} teams={tl} showGameweek xgFor={f} />
                ))}
              </div>
            ) : null}
            {results.length ? (
              <div className="flex flex-col gap-1.5">
                <div className="text-[10px] font-bold tracking-wide text-muted-foreground uppercase">Recent results</div>
                {results.map((f) => (
                  <MatchCard key={f.id} fixture={toFixtureLite(f)} teams={tl} showGameweek xgFor={f} />
                ))}
              </div>
            ) : null}
          </div>
        </SectionCard>
      </div>

      <Suspense fallback={<Skeleton className="h-[34rem] w-full" />}>
        <ClubShots teamId={team.id} />
      </Suspense>

      <div className="flex flex-col gap-4">
        <SectionCard title="Set-piece takers" description="Order of duty as listed by the Premier League">
          <div className="grid gap-2 text-xs md:grid-cols-3">
            {(
              [
                ["Penalties", duties.penalties, "penaltyTaker"],
                ["Direct free kicks", duties.freeKicks, "freeKickTaker"],
                ["Corners & indirect", duties.corners, "cornerTaker"],
              ] as const
            ).map(([label, list, g]) => (
              <div key={label} className="rounded-lg bg-muted/40 px-3 py-2 ring-1 ring-border/60">
                <div className="mb-1 text-[10px] font-bold tracking-wide text-muted-foreground uppercase">
                  <StatTooltip glossary={g}>{label}</StatTooltip>
                </div>
                <ol className="flex flex-wrap gap-x-3 gap-y-1">
                  {list.map((p, i) => (
                    <li key={p.id} className="inline-flex items-center gap-1">
                      <span className="text-muted-foreground tabular">{i + 1}.</span>
                      <PlayerHoverCard player={toPlayerLite(p)} team={lite}>
                        {p.webName}
                      </PlayerHoverCard>
                    </li>
                  ))}
                  {!list.length ? <li className="text-muted-foreground">Not listed</li> : null}
                </ol>
              </div>
            ))}
          </div>
        </SectionCard>
        <SectionCard title="Stadium" href="/stadiums" hrefLabel="All stadiums">
          {stadium ? (
            <div className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
              {stadium.image ? (
                <div className="relative overflow-hidden rounded-lg">
                  <img src={commonsThumb(stadium.image.url, 960)} alt={stadium.name} className="aspect-video w-full object-cover" loading="lazy" />
                  <div className="absolute right-1 bottom-1 rounded bg-black/60 px-1.5 py-0.5 text-[9px] text-white/80">
                    {stadium.image.author ? `© ${stadium.image.author} · ` : ""}
                    {stadium.image.license ?? ""}
                  </div>
                </div>
              ) : null}
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <Mini label="Capacity" value={fmtNumber(stadium.capacity)} />
                  <Mini label="Opened" value={stadium.opened} />
                  <Mini label="City" value={stadium.city} />
                </div>
                {stadium.description ? <p className="text-xs leading-relaxed text-muted-foreground">{stadium.description}</p> : null}
                <div className="flex gap-3 text-[11px]">
                  {stadium.wikipedia ? (
                    <a href={stadium.wikipedia} target="_blank" rel="noreferrer" className="font-semibold text-muted-foreground hover:text-foreground">
                      Wikipedia
                    </a>
                  ) : null}
                  {stadium.image?.page ? (
                    <a href={stadium.image.page} target="_blank" rel="noreferrer" className="font-semibold text-muted-foreground hover:text-foreground">
                      Photo credit
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No stadium record.</p>
          )}
        </SectionCard>
      </div>

      <SectionCard title={`${team.name} squad`} description={`${squad.length} registered players · ordered by minutes played`} href="/players" hrefLabel="All players">
        <div className="flex flex-col gap-5">
          {positions.map((pos) => {
            const group = squad.filter((p) => p.position === pos);
            if (!group.length) return null;
            return (
              <div key={pos}>
                <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  <Flag className="size-3.5" /> {POS_NAME[pos]} <span className="font-normal">({group.length})</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                  {group.map((p, i) => (
                    <Reveal key={p.id} index={i}>
                      <PlayerCard player={toPlayerLite(p)} team={lite} compact />
                    </Reveal>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      <div className="flex flex-wrap gap-2 text-xs">
        <Link href={`/head-to-head?a=${team.slug}`} className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-semibold ring-1 ring-border hover:bg-muted">
          <Activity className="size-3.5" /> Compare {team.shortName} head-to-head
        </Link>
        <Link href={`/stats/clubs`} className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-semibold ring-1 ring-border hover:bg-muted">
          <Target className="size-3.5" /> Club stats
        </Link>
        <Link href={`/players?club=${team.slug}`} className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-semibold ring-1 ring-border hover:bg-muted">
          <Wallet className="size-3.5" /> Browse squad in Players
        </Link>
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-muted/40 px-3 py-2 ring-1 ring-border/60">
      <div className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">{label}</div>
      <div className="text-base font-extrabold tabular">{value}</div>
    </div>
  );
}

function Leader({ label, player, value, team }: { label: string; player: ReturnType<typeof toPlayerLite> | null; value: string; team: ReturnType<typeof teamLiteMap>[number] }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 ring-1 ring-border/60">
      <div className="flex items-center gap-2">
        {player ? <PlayerPhoto src={player.photoSmall} name={player.name} size={36} rounded /> : null}
        <div className="leading-tight">
          <div className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">{label}</div>
          {player ? (
            <PlayerHoverCard player={player} team={team} className="text-sm font-bold">
              {player.name}
            </PlayerHoverCard>
          ) : (
            <span className="text-sm text-muted-foreground">—</span>
          )}
        </div>
      </div>
      <span className="text-sm font-bold tabular">{value}</span>
    </div>
  );
}

export { ordinal as _ordinal };

/**
 * Season shot map (taken / conceded). Rendered per request rather than at build: it reads every match the club
 * has played (~7 ESPN requests each, cached per match for up to a month once fetched).
 */
async function ClubShots({ teamId }: { teamId: number }) {
  await connection();
  const { teams, fixtures } = await getSeasonContext();
  const team = teams.find((t) => t.id === teamId);
  const shots = await getClubSeasonShots(teamId, fixtures);
  if (!team || (!shots.for.length && !shots.against.length)) return null;
  const opponents = Object.fromEntries(teams.map((t) => [t.id, { abbr: t.abbr, name: t.name, badge: t.badge }]));
  return (
    <SectionCard title="Season shot map" description={`${shots.for.length} shots taken and ${shots.against.length} conceded in the Premier League this season`}>
      <SeasonShotMap shots={shots.for} against={shots.against} color={readableOn(team.chart, "light")} opponents={opponents} showShooter />
    </SectionCard>
  );
}
