import Link from "next/link";
import { CalendarCheck, Flame, Goal, Shield, ShieldAlert, Swords, Target, Trophy } from "lucide-react";
import { CountdownBanner } from "@/components/countdown-banner";
import { StatTile } from "@/components/stat-tile";
import { SectionCard } from "@/components/section-card";
import { StandingsTable } from "@/components/standings-table";
import { RecordsFeed } from "@/components/records-feed";
import { PlayerPhoto } from "@/components/media/player-photo";
import { PlayerHoverCard } from "@/components/tooltips/player-hover-card";
import { ClubBadge } from "@/components/media/club-badge";
import { getRecords } from "@/lib/data";
import { getNextFixture, getSeasonContext, seasonTotals } from "@/lib/data/view";
import { leaders } from "@/lib/data/derive/leaders";
import { teamLiteMap, toPlayerLite } from "@/lib/lite";
import { fmtDate, fmtTime, playerDisplayName } from "@/lib/format";
import { SEASON_LABEL } from "@/lib/constants";

export default async function HomePage() {
  const [{ teams, players, fixtures, standings, gameweeks }, next, records] = await Promise.all([getSeasonContext(), getNextFixture(), getRecords()]);
  const tl = teamLiteMap(teams);
  const totals = seasonTotals(fixtures);
  const scorers = leaders(players, "goals", { limit: 10 });
  const assisters = leaders(players, "assists", { limit: 1 });
  const keepers = leaders(players, "cleanSheets", { limit: 1, position: "GKP" });
  const golden = scorers[0];
  const current = gameweeks.find((g) => g.isCurrent) ?? null;
  const nextGw = gameweeks.find((g) => g.isNext) ?? null;
  const leader = standings[0];
  const leaderTeam = leader ? tl[leader.teamId] : undefined;
  const nf = next.fixture;
  const home = nf ? tl[nf.homeId] : undefined;
  const away = nf ? tl[nf.awayId] : undefined;
  const progress = totals.total ? Math.round((totals.played / totals.total) * 100) : 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <CountdownBanner
          kickoff={nf?.kickoff ?? null}
          tag={next.gameweek ? `GW${next.gameweek}` : "PL"}
          title={nf ? `${home?.shortName ?? "?"} vs ${away?.shortName ?? "?"}` : "Season complete"}
          subtitle={nf ? `${fmtDate(nf.kickoff)} · ${fmtTime(nf.kickoff)} UK` : undefined}
          href={nf ? `/fixtures/${nf.id}` : "/fixtures"}
        />
        <StatTile
          label={`${SEASON_LABEL} Season progress`}
          value={progress}
          suffix="%"
          icon={<CalendarCheck />}
          caption={`${totals.played} of ${totals.total} matches played · ${current ? current.name : nextGw ? `${nextGw.name} next` : "—"}`}
          href="/fixtures"
          media={
            <div className="flex h-2 w-24 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-pl-green" style={{ width: `${progress}%` }} />
            </div>
          }
        />
        <StatTile
          label="Golden Boot leader"
          value={golden?.value ?? 0}
          suffix=" goals"
          icon={<Trophy />}
          glossary="goals"
          caption={golden ? `${playerDisplayName(golden.player)} · ${tl[golden.player.teamId]?.shortName} · ${golden.player.xG.toFixed(1)} xG` : "—"}
          href={golden ? `/players/${golden.player.id}` : "/stats/players"}
          accent={golden ? tl[golden.player.teamId]?.primary : undefined}
          media={golden ? <PlayerPhoto src={golden.player.photo} name={playerDisplayName(golden.player)} size={56} /> : null}
        />
        <StatTile
          label="Goals this season"
          value={totals.goals}
          icon={<Goal />}
          glossary="goals"
          delta={{ value: totals.goalsPerMatch, label: "per match", decimals: 2 }}
          caption={`${totals.homeWins} home wins · ${totals.awayWins} away wins · ${totals.draws} draws`}
          href="/stats/clubs"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Table toppers"
          value={leader?.points ?? 0}
          suffix=" pts"
          icon={<Shield />}
          caption={leader ? `${leaderTeam?.name} · P${leader.played} · GD ${leader.gd > 0 ? "+" : ""}${leader.gd}` : "—"}
          href={leaderTeam ? `/clubs/${leaderTeam.slug}` : "/table"}
          accent={leaderTeam?.primary}
          media={leaderTeam ? <ClubBadge src={leaderTeam.badge} name={leaderTeam.name} size={44} /> : null}
        />
        <StatTile
          label="Cards shown"
          value={totals.yellow + totals.red}
          icon={<ShieldAlert />}
          glossary="yellowCards"
          caption={`${totals.yellow} yellow · ${totals.red} red · ${totals.played ? ((totals.yellow + totals.red) / totals.played).toFixed(1) : 0} per match`}
          href="/stats/players?tab=yellowCards"
        />
        <StatTile
          label="Golden Glove leader"
          value={keepers[0]?.value ?? 0}
          suffix=" clean sheets"
          icon={<Target />}
          glossary="cleanSheets"
          caption={keepers[0] ? `${playerDisplayName(keepers[0].player)} · ${tl[keepers[0].player.teamId]?.shortName} · ${keepers[0].player.saves} saves` : "—"}
          href={keepers[0] ? `/players/${keepers[0].player.id}` : "/stats/players"}
          accent={keepers[0] ? tl[keepers[0].player.teamId]?.primary : undefined}
          media={keepers[0] ? <PlayerPhoto src={keepers[0].player.photo} name={playerDisplayName(keepers[0].player)} size={56} /> : null}
        />
        <Link
          href="/rivalries"
          className="group relative flex flex-col justify-between gap-3 overflow-hidden rounded-xl bg-[linear-gradient(135deg,#37003c_0%,#6a0dad_60%,#e90052_140%)] p-4 text-white ring-1 ring-white/10 transition-transform hover:-translate-y-0.5"
        >
          <div className="pointer-events-none absolute -right-8 -bottom-10 size-40 rounded-full bg-white/10 blur-2xl" />
          <div className="flex items-center gap-2 text-sm font-bold">
            <Flame className="size-4 fill-pl-pink text-pl-pink" /> Derby day
          </div>
          <p className="text-xs leading-snug opacity-90">
            North London, Manchester, Merseyside, Tyne–Wear. Eleven rivalries with the full backstory, notable matches and this season&apos;s results.
          </p>
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Swords className="size-3.5" /> Explore rivalries and head-to-head
          </div>
        </Link>
      </div>

      <div className="grid gap-3 xl:grid-cols-[1fr_1fr_1.35fr]">
        <SectionCard title={`${SEASON_LABEL} League Table`} href="/table" hrefLabel="Full table">
          <StandingsTable rows={standings} teams={tl} compact limit={10} />
        </SectionCard>
        <SectionCard title="Top Scorers" href="/stats/players" hrefLabel="All leaderboards">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                <th className="w-8 py-2 text-left">Pos</th>
                <th className="py-2 text-left">Player</th>
                <th className="px-2 py-2 text-right">G</th>
                <th className="px-2 py-2 text-right">A</th>
                <th className="hidden px-2 py-2 text-right sm:table-cell">xG</th>
              </tr>
            </thead>
            <tbody>
              {scorers.map((r) => {
                const t = tl[r.player.teamId];
                return (
                  <tr key={r.player.id} className="border-t border-border/60 hover:bg-muted/40">
                    <td className="py-1.5 font-bold tabular">{r.rank}</td>
                    <td className="py-1.5">
                      <span className="inline-flex items-center gap-2">
                        <PlayerPhoto src={r.player.photoSmall} name={playerDisplayName(r.player)} size={28} rounded />
                        <span className="flex min-w-0 flex-col leading-tight">
                          <PlayerHoverCard player={toPlayerLite(r.player)} team={t}>
                            {r.player.webName}
                          </PlayerHoverCard>
                          <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                            {t ? <img src={t.badge} alt="" className="size-3" /> : null}
                            {t?.shortName}
                          </span>
                        </span>
                      </span>
                    </td>
                    <td className="px-2 py-1.5 text-right font-extrabold tabular">{r.value}</td>
                    <td className="px-2 py-1.5 text-right tabular">{r.player.assists}</td>
                    <td className="hidden px-2 py-1.5 text-right text-muted-foreground tabular sm:table-cell">{r.player.xG.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {assisters[0] ? (
            <div className="mt-3 rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              Playmaker: <span className="font-semibold text-foreground">{playerDisplayName(assisters[0].player)}</span> leads assists with {assisters[0].value}.
            </div>
          ) : null}
        </SectionCard>
        <SectionCard title={`${SEASON_LABEL} Stats & Records`} description="Generated from every result so far">
          <RecordsFeed cards={records} teams={tl} limit={8} />
        </SectionCard>
      </div>
    </div>
  );
}
