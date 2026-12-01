"use client";

import * as React from "react";
import { LazyStadiumFlyIn, LazyStadiumFlyIn3D } from "@/components/map/lazy";
import { GOOGLE_3D_ENABLED, introHeading } from "@/components/map/google-3d";
import { commonsThumb } from "@/lib/data/images";
import type { Stadium } from "@/lib/data/types";
import type { TeamLite } from "@/lib/lite";
import { fmtNumber, ordinal } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Aerial fly-in onto the club's ground with the identity overlay fading in once the camera settles. */
export function ClubHero({ team, stadium, rank, points, played }: { team: TeamLite; stadium: Stadium | null; rank: number | null; points: number | null; played: number | null }) {
  const [settled, setSettled] = React.useState(false);
  // Photorealistic 3D when a Google key is configured; the satellite map otherwise or if Google cannot start.
  const [googleFailed, setGoogleFailed] = React.useState(false);
  // Grounds whose map imagery predates them (Everton's Google 3D tiles still show the building site) get the photo.
  const photoOnly = Boolean(stadium?.aerialOutdated && stadium.image);
  const google = GOOGLE_3D_ENABLED && !googleFailed && !photoOnly;
  const onSettled = React.useCallback(() => setSettled(true), []);
  const onUnavailable = React.useCallback(() => setGoogleFailed(true), []);
  return (
    <div className="relative h-[300px] overflow-hidden rounded-2xl ring-1 ring-border/70 sm:h-[380px]">
      {stadium && photoOnly && stadium.image ? (
        <img src={commonsThumb(stadium.image.url, 1920)} alt={stadium.name} className="absolute inset-0 size-full object-cover" onLoad={onSettled} />
      ) : stadium && google ? (
        <LazyStadiumFlyIn3D
          lat={stadium.lat}
          lng={stadium.lng}
          heading={introHeading(stadium.id)}
          badge={team.badge}
          name={stadium.name}
          className="absolute inset-0" onSettled={onSettled} onUnavailable={onUnavailable} />
      ) : stadium ? (
        <LazyStadiumFlyIn lat={stadium.lat} lng={stadium.lng} fallbackImage={stadium.image ? commonsThumb(stadium.image.url, 960) : null} className="absolute inset-0" onSettled={onSettled} />
      ) : (
        <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${team.primary}, #0d0612)` }} />
      )}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          // Neutral shade only behind the text: a club-colour wash tinted the whole stadium view (owner feedback).
          background: "linear-gradient(180deg, rgba(7,3,9,0) 0%, rgba(7,3,9,0) 50%, rgba(7,3,9,0.55) 78%, rgba(7,3,9,0.82) 100%)",
          // Google's terms require its logo and attribution (along the bottom edge) to stay legible, so the
          // shade stops just above that strip in 3D mode.
          ...(google ? { maskImage: "linear-gradient(to top, transparent 0, transparent 24px, black 44px)" } : null),
        }}
      />
      {/* Thin club-colour accent along the bottom edge keeps the identity without tinting the map. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1" style={{ background: team.primary }} />
      <div className={cn("absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-white transition-all duration-700", google && "pb-9", settled ? "translate-y-0 opacity-100" : "translate-y-3 opacity-90")}>
        <div className="flex items-end gap-4">
          <img src={team.badge} alt="" className="size-20 drop-shadow-[0_6px_18px_rgba(0,0,0,0.6)] sm:size-24" />
          <div>
            <div className="text-xs font-semibold tracking-widest uppercase opacity-80">{team.nickname}</div>
            <h1 className="text-3xl font-black tracking-tight drop-shadow sm:text-4xl">{team.name}</h1>
            {stadium ? (
              <div className="mt-1 text-xs opacity-90">
                {stadium.name}, {stadium.city} · {fmtNumber(stadium.capacity)} capacity · opened {stadium.opened}
              </div>
            ) : null}
          </div>
        </div>
        <div className="hidden items-end gap-5 sm:flex">
          <div className="text-right">
            <div className="text-[10px] font-semibold tracking-widest uppercase opacity-80">Position</div>
            <div className="text-3xl font-black tabular">{rank ? ordinal(rank) : "—"}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-semibold tracking-widest uppercase opacity-80">Points</div>
            <div className="text-3xl font-black tabular">{points ?? "—"}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-semibold tracking-widest uppercase opacity-80">Played</div>
            <div className="text-3xl font-black tabular">{played ?? "—"}</div>
          </div>
          <img src={team.kit} alt="" className="size-20 drop-shadow-[0_6px_18px_rgba(0,0,0,0.6)]" />
        </div>
      </div>
    </div>
  );
}
