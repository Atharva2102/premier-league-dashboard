import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Activity, Award, Crosshair, Goal, Hand, ShieldAlert, Sparkles, Timer } from "lucide-react";
import { StatTile } from "@/components/stat-tile";
import { SectionCard } from "@/components/section-card";
import { PlayerPhoto } from "@/components/media/player-photo";
import { PlayerHistoryChart, type HistoryPoint } from "@/components/player-history-chart";
import { StatTooltip } from "@/components/tooltips/stat-tooltip";
import { Age } from "@/components/age";
import { Skeleton } from "@/components/ui/skeleton";
import { POS_LABEL } from "@/components/tooltips/player-hover-card";
import { SeasonShotMap } from "@/components/match/season-shot-map";
import { getPlayerHistory } from "@/lib/data";
import { getPlayerSeasonShots } from "@/lib/data/season-shots";
import { readableOn } from "@/lib/colors";
import { getSeasonContext } from "@/lib/data/view";
import { leaders } from "@/lib/data/derive/leaders";
import { teamLiteMap } from "@/lib/lite";
import { fmtDate, fmtNumber, ordinal, playerDisplayName } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SEASON_LABEL } from "@/lib/constants";

export async function generateMetadata({ params }: PageProps<"/players/[id]">): Promise<Metadata> {
  const { id } = await params;
  const { players } = await getSeasonContext();
  const p = players.find((x) => x.id === Number(id));
  if (!p) return { title: "Player" };
  const name = playerDisplayName(p);
  return { title: name, description: `${name}: ${SEASON_LABEL} Premier League goals, assists, expected goals, minutes and gameweek-by-gameweek history.` };
}

export default function PlayerPage({ params }: PageProps<"/players/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Player params={params} />
    </Suspense>
  );
}

async function Player({ params }: { params: PageProps<"/players/[id]">["params"] }) {
  const { id } = await params;
  const { teams, players, fixtures } = await getSeasonContext();
  const p = players.find((x) => x.id === Number(id));
  if (!p) notFound();
  const tl = teamLiteMap(teams);
  const team = tl[p.teamId];
  const name = playerDisplayName(p);
  const gk = p.position === "GKP";
  const per90 = (v: number) => (p.minutes ? (v / p.minutes) * 90 : 0);
  const rankIn = (key: Parameters<typeof leaders>[1]) => {
    const rows = leaders(players, key, { limit: 500 });
    const r = rows.find((x) => x.player.id === p.id);
    return r ? r.rank : null;
  };
  const goalsRank = rankIn("goals");
  const assistsRank = rankIn("assists");
  const upcoming = fixtures.filter((f) => !f.finished && (f.homeId === p.teamId || f.awayId === p.teamId)).slice(0, 8);
  const duties = [
    p.penaltiesOrder ? `${ordinal(p.penaltiesOrder)} choice penalty taker` : null,
    p.freeKicksOrder ? `${ordinal(p.freeKicksOrder)} choice free-kick taker` : null,
    p.cornersOrder ? `${ordinal(p.cornersOrder)} choice corner taker` : null,
  ].filter(Boolean) as string[];

  return (
    <div className="flex flex-col gap-4">
      <div
        className="relative overflow-hidden rounded-2xl ring-1 ring-border/70"
        style={{
          background: `linear-gradient(120deg, color-mix(in oklab, ${team?.primary ?? "#37003c"} 70%, #0d0612) 0%, color-mix(in oklab, ${team?.primary ?? "#37003c"} 25%, var(--card)) 60%, var(--card) 100%)`,
        }}
      >
        {team ? <img src={team.badge} alt="" aria-hidden className="pointer-events-none absolute top-1/2 right-40 size-72 -translate-y-1/2 opacity-10" /> : null}
        <div className="relative grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-end">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-widest uppercase opacity-80">
              {team ? (
                <Link href={`/clubs/${team.slug}`} className="inline-flex items-center gap-1.5 hover:underline">
                  <img src={team.badge} alt="" className="size-5" /> {team.name}
                </Link>
              ) : null}
              <span>·</span>
              <span>{POS_LABEL[p.position]}</span>
            </div>
            <h1 className="text-3xl font-black tracking-tight sm:text-5xl">
              <span className="block text-base font-semibold opacity-80 sm:text-xl">{p.firstName}</span>
              {p.knownName ?? p.secondName}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {p.squadNumber ? <span className="rounded-md bg-background/60 px-2 py-1 font-mono text-lg font-black tabular backdrop-blur">#{p.squadNumber}</span> : null}
              <span className="rounded-md bg-background/60 px-2 py-1 backdrop-blur">
                Age <Age birthDate={p.birthDate} />
              </span>
              <span className="rounded-md bg-background/60 px-2 py-1 backdrop-blur">£{p.price.toFixed(1)}m · {p.selectedBy.toFixed(1)}% owned</span>
              {goalsRank && p.goals > 0 ? <span className="rounded-md bg-pl-green/20 px-2 py-1 font-semibold text-pl-green">{ordinal(goalsRank)} for goals</span> : null}
              {assistsRank && p.assists > 0 ? <span className="rounded-md bg-pl-cyan/20 px-2 py-1 font-semibold text-pl-cyan">{ordinal(assistsRank)} for assists</span> : null}
            </div>
            {p.news ? <NewsPill status={p.status} news={p.news} /> : null}
            {duties.length ? <div className="text-xs opacity-90">{duties.join(" · ")}</div> : null}
          </div>
          <PlayerPhoto src={p.photo} name={name} size={220} priority className="mx-auto -mb-5 drop-shadow-[0_12px_30px_rgba(0,0,0,0.5)] sm:mx-0" />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {gk ? (
          <>
            <StatTile label="Clean sheets" value={p.cleanSheets} icon={<Hand />} glossary="cleanSheets" caption={`${p.goalsConceded} conceded · ${p.xGC.toFixed(2)} xGC`} />
            <StatTile label="Saves" value={p.saves} icon={<Crosshair />} glossary="saves" caption={`${per90(p.saves).toFixed(2)} per 90 · ${p.penaltiesSaved} penalties saved`} />
          </>
        ) : (
          <>
            <StatTile label="Goals" value={p.goals} icon={<Goal />} glossary="goals" delta={{ value: p.goals - p.xG, label: "vs xG", decimals: 2 }} caption={`${p.xG.toFixed(2)} xG · ${per90(p.goals).toFixed(2)} per 90`} />
            <StatTile label="Assists" value={p.assists} icon={<Sparkles />} glossary="assists" delta={{ value: p.assists - p.xA, label: "vs xA", decimals: 2 }} caption={`${p.xA.toFixed(2)} xA · ${per90(p.assists).toFixed(2)} per 90`} />
          </>
        )}
        <StatTile label="Minutes" value={p.minutes} icon={<Timer />} glossary="minutes" caption={`${p.starts} starts · ${p.minutes ? Math.round(p.minutes / Math.max(1, p.starts)) : 0} min per start`} />
        <StatTile label="FPL points" value={p.totalPoints} icon={<Award />} glossary="bonus" caption={`${p.pointsPerGame.toFixed(1)} per game · ${p.bonus} bonus · form ${p.form.toFixed(1)}`} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Defensive contribution" value={p.defensiveContribution} icon={<Activity />} glossary="defensiveContribution" caption={`${p.tackles} tackles · ${p.cbi} CBI · ${p.recoveries} recoveries`} />
        <StatTile label="ICT index" value={p.ictIndex} decimals={1} glossary="ictIndex" caption={`Influence ${p.influence.toFixed(0)} · Creativity ${p.creativity.toFixed(0)} · Threat ${p.threat.toFixed(0)}`} />
        <StatTile label="Discipline" value={p.yellowCards + p.redCards} suffix=" cards" icon={<ShieldAlert />} glossary="yellowCards" caption={`${p.yellowCards} yellow · ${p.redCards} red · ${p.ownGoals} own goals`} />
        <StatTile label="Expected goal involvements" value={p.xGI} decimals={2} glossary="xGI" caption={`${(p.goals + p.assists)} actual G+A · ${(p.xGPer90).toFixed(2)} xG/90`} />
      </div>

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <PlayerShots playerId={p.id} />
      </Suspense>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Suspense fallback={<Skeleton className="h-72 w-full" />}>
          <History playerId={p.id} color={team?.chart ?? "#e90052"} />
        </Suspense>
        <NextUp teamId={p.teamId} upcoming={upcoming} tl={tl} />
      </div>
    </div>
  );
}

/** Season shot map from ESPN's per-shot data, for the matches this player appeared in. */
async function PlayerShots({ playerId }: { playerId: number }) {
  const [{ teams, players, fixtures }, summary] = await Promise.all([getSeasonContext(), getPlayerHistory(playerId).catch(() => null)]);
  const p = players.find((x) => x.id === playerId);
  if (!p) return null;
  const team = teams.find((t) => t.id === p.teamId);
  const appeared = new Set((summary?.history ?? []).filter((h) => h.minutes > 0).map((h) => h.fixture));
  const shots = p.espnId && appeared.size ? await getPlayerSeasonShots(p.espnId, fixtures.filter((f) => appeared.has(f.id))) : [];
  if (!shots.length && p.position === "GKP") return null;
  const opponents = Object.fromEntries(teams.map((t) => [t.id, { abbr: t.abbr, name: t.name, badge: t.badge }]));
  return (
    <SectionCard title="Season shot map" description={`Every shot in the Premier League this season · ${shots.length} shot${shots.length === 1 ? "" : "s"}`}>
      {shots.length ? (
        <SeasonShotMap shots={shots} color={readableOn(team?.chart ?? "#37003c", "light")} opponents={opponents} />
      ) : (
        <p className="text-sm text-muted-foreground">{p.espnId ? "No shots recorded in the Premier League yet this season." : "Shot data isn't available for this player yet."}</p>
      )}
    </SectionCard>
  );
}

async function History({ playerId, color }: { playerId: number; color: string }) {
  const [{ teams, fixtures }, summary] = await Promise.all([getSeasonContext(), getPlayerHistory(playerId).catch(() => null)]);
  const tl = teamLiteMap(teams);
  const history: HistoryPoint[] = (summary?.history ?? []).map((h) => {
    const f = fixtures.find((x) => x.id === h.fixture);
    const home = h.was_home;
    return {
      gw: h.round,
      points: h.total_points,
      minutes: h.minutes,
      goals: h.goals_scored,
      assists: h.assists,
      xG: h.expected_goals,
      xA: h.expected_assists,
      bonus: h.bonus,
      opponentId: h.opponent_team,
      home,
      scoreFor: f ? (home ? f.homeScore : f.awayScore) : (home ? h.team_h_score : h.team_a_score),
      scoreAgainst: f ? (home ? f.awayScore : f.homeScore) : (home ? h.team_a_score : h.team_h_score),
    };
  });
  const past = summary?.history_past ?? [];
  return (
    <SectionCard title="Gameweek by gameweek" description="FPL points per appearance. Grey bars are unused-substitute or absent gameweeks.">
      <PlayerHistoryChart history={history} teams={tl} color={color} />
      {history.length ? (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                <th className="py-1 text-left">GW</th>
                <th className="py-1 text-left">Opponent</th>
                <th className="px-2 py-1 text-right">Score</th>
                <th className="px-2 py-1 text-right">Min</th>
                <th className="px-2 py-1 text-right">G</th>
                <th className="px-2 py-1 text-right">A</th>
                <th className="px-2 py-1 text-right">xG</th>
                <th className="px-2 py-1 text-right">xA</th>
                <th className="px-2 py-1 text-right">Bon</th>
                <th className="px-2 py-1 text-right">Pts</th>
              </tr>
            </thead>
            <tbody>
              {[...history].reverse().map((h) => {
                const opp = tl[h.opponentId];
                return (
                  <tr key={`${h.gw}-${h.opponentId}`} className="border-t border-border/60">
                    <td className="py-1 tabular">{h.gw}</td>
                    <td className="py-1">
                      <span className="inline-flex items-center gap-1.5">
                        {opp ? <img src={opp.badge} alt="" className="size-4" /> : null}
                        {opp?.abbr ?? "?"} <span className="text-muted-foreground">({h.home ? "H" : "A"})</span>
                      </span>
                    </td>
                    <td className="px-2 py-1 text-right tabular">{h.scoreFor !== null ? `${h.scoreFor}–${h.scoreAgainst}` : "—"}</td>
                    <td className="px-2 py-1 text-right tabular">{h.minutes}</td>
                    <td className="px-2 py-1 text-right tabular">{h.goals}</td>
                    <td className="px-2 py-1 text-right tabular">{h.assists}</td>
                    <td className="px-2 py-1 text-right text-muted-foreground tabular">{h.xG.toFixed(2)}</td>
                    <td className="px-2 py-1 text-right text-muted-foreground tabular">{h.xA.toFixed(2)}</td>
                    <td className="px-2 py-1 text-right tabular">{h.bonus}</td>
                    <td className="px-2 py-1 text-right font-bold tabular">{h.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      {past.length ? (
        <div className="mt-4">
          <div className="mb-1 text-[10px] font-bold tracking-wide text-muted-foreground uppercase">Previous Premier League seasons</div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                  <th className="py-1 text-left">Season</th>
                  <th className="px-2 py-1 text-right">Min</th>
                  <th className="px-2 py-1 text-right">G</th>
                  <th className="px-2 py-1 text-right">A</th>
                  <th className="px-2 py-1 text-right">CS</th>
                  <th className="px-2 py-1 text-right">YC</th>
                  <th className="px-2 py-1 text-right">Pts</th>
                </tr>
              </thead>
              <tbody>
                {[...past].reverse().slice(0, 6).map((s) => (
                  <tr key={s.season_name} className="border-t border-border/60">
                    <td className="py-1 font-semibold">{s.season_name}</td>
                    <td className="px-2 py-1 text-right tabular">{fmtNumber(s.minutes)}</td>
                    <td className="px-2 py-1 text-right tabular">{s.goals_scored}</td>
                    <td className="px-2 py-1 text-right tabular">{s.assists}</td>
                    <td className="px-2 py-1 text-right tabular">{s.clean_sheets}</td>
                    <td className="px-2 py-1 text-right tabular">{s.yellow_cards}</td>
                    <td className="px-2 py-1 text-right font-bold tabular">{s.total_points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </SectionCard>
  );
}

// FPL status codes: a available, d doubtful, i injured, s suspended, u unavailable (usually left the club), n not eligible.
const NEWS_STATUS: Record<string, { label: string; dot: string }> = {
  a: { label: "Update", dot: "bg-win" },
  d: { label: "Doubtful", dot: "bg-pl-yellow" },
  i: { label: "Injured", dot: "bg-loss" },
  s: { label: "Suspended", dot: "bg-loss" },
  u: { label: "Unavailable", dot: "bg-muted-foreground" },
  n: { label: "Not eligible", dot: "bg-muted-foreground" },
};

/** Availability note as a compact glass pill: a coloured status dot carries the severity, the text stays readable. */
function NewsPill({ status, news }: { status: string; news: string }) {
  const s = NEWS_STATUS[status] ?? NEWS_STATUS.a;
  return (
    <div className="inline-flex w-fit max-w-full items-center gap-2 rounded-full bg-background/70 py-1 pr-3 pl-1.5 text-xs ring-1 ring-white/10 backdrop-blur">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase">
        <span className={cn("size-1.5 rounded-full", s.dot)} />
        {s.label}
      </span>
      <span className="truncate font-medium">{news}</span>
    </div>
  );
}

/** FPL's fixture difficulty colours (1 easiest, 5 hardest), as on the official Fixture Difficulty Rating table. */
const FDR_STYLE: Record<number, string> = {
  1: "bg-[#257d5a] text-white",
  2: "bg-[#00ff86] text-[#0d0612]",
  3: "bg-[#e7e7e7] text-[#0d0612]",
  4: "bg-[#ff1751] text-white",
  5: "bg-[#80072d] text-white",
};

type Upcoming = Awaited<ReturnType<typeof getSeasonContext>>["fixtures"][number];

/** The next eight fixtures: a difficulty strip to read the run at a glance, then one row per match. */
function NextUp({ teamId, upcoming, tl }: { teamId: number; upcoming: Upcoming[]; tl: ReturnType<typeof teamLiteMap> }) {
  const rows = upcoming.map((f) => {
    const home = f.homeId === teamId;
    return { f, home, opp: tl[home ? f.awayId : f.homeId], difficulty: home ? f.homeDifficulty : f.awayDifficulty };
  });
  const avg = rows.length ? rows.reduce((a, r) => a + r.difficulty, 0) / rows.length : 0;
  return (
    <SectionCard
      title="Next up"
      description={rows.length ? `Next ${rows.length} fixture${rows.length === 1 ? "" : "s"} · average difficulty ${avg.toFixed(1)}/5` : "Season complete"}
    >
      {rows.length ? (
        <div className="flex flex-col gap-3">
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` }} aria-hidden>
            {rows.map(({ f, home, opp, difficulty }) => (
              <div key={f.id} className={cn("rounded-md px-1 py-1.5 text-center leading-tight", FDR_STYLE[difficulty] ?? FDR_STYLE[3])}>
                <div className="text-xs font-extrabold">{opp?.abbr ?? "?"}</div>
                <div className="text-[10px] font-semibold opacity-80">{home ? "Home" : "Away"}</div>
              </div>
            ))}
          </div>
          <ul className="flex flex-col gap-2">
            {rows.map(({ f, home, opp, difficulty }) => (
              <li key={f.id}>
                <Link href={`/fixtures/${f.id}`} className="flex items-center gap-3 rounded-lg bg-muted/40 p-3 ring-1 ring-border/60 hover:bg-muted/70">
                  {opp ? <img src={opp.badge} alt="" className="size-9" /> : null}
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold">
                      {home ? "vs" : "at"} {opp?.name ?? "TBC"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      GW{f.gameweek} · {f.kickoff ? `${fmtDate(f.kickoff, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} UK` : "Date to be confirmed"}
                    </div>
                  </div>
                  <span className={cn("ml-auto shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold", FDR_STYLE[difficulty] ?? FDR_STYLE[3])}>
                    <StatTooltip glossary="strength">Difficulty {difficulty}/5</StatTooltip>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No remaining fixtures.</p>
      )}
    </SectionCard>
  );
}
