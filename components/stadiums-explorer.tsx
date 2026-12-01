"use client";

import * as React from "react";
import Link from "next/link";
import { LazyStadiumMap, LazyStadiumMap3D } from "@/components/map/lazy";
import { GOOGLE_3D_ENABLED } from "@/components/map/google-3d";
import { commonsThumb } from "@/lib/data/images";
import type { StadiumWithTeam } from "@/components/map/stadium-map";
import { fmtNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export function StadiumsExplorer({ items, initialId }: { items: StadiumWithTeam[]; initialId?: string }) {
  const [selected, setSelected] = React.useState<string | null>(initialId ?? null);
  const sel = items.find((i) => i.stadium.id === selected) ?? null;
  const [googleFailed, setGoogleFailed] = React.useState(false);
  const onUnavailable = React.useCallback(() => setGoogleFailed(true), []);
  const mapClass = "h-[420px] overflow-hidden rounded-xl ring-1 ring-border/70 xl:h-[520px]";
  const ordered = [...items].sort((x, y) => y.stadium.capacity - x.stadium.capacity);

  // Picking a ground from the cards below the map: scroll back to the top first, then start the fly-in,
  // so the camera move is not missed while the map is off screen.
  const pending = React.useRef<(() => void) | null>(null);
  const pickFromList = (id: string) => {
    pending.current?.();
    if (window.scrollY < 48) {
      setSelected(id);
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timer = 0;
    const start = () => {
      window.removeEventListener("scrollend", start);
      window.clearTimeout(timer);
      pending.current = null;
      setSelected(id);
    };
    pending.current = () => {
      window.removeEventListener("scrollend", start);
      window.clearTimeout(timer);
    };
    window.addEventListener("scrollend", start, { once: true });
    timer = window.setTimeout(start, 1000); // browsers without `scrollend`, or an interrupted scroll
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };
  React.useEffect(() => () => pending.current?.(), []);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        {GOOGLE_3D_ENABLED && !googleFailed ? (
          <LazyStadiumMap3D items={items} selectedId={selected} onSelect={setSelected} className={mapClass} onUnavailable={onUnavailable} />
        ) : (
          <LazyStadiumMap items={items} selectedId={selected} onSelect={setSelected} className={mapClass} />
        )}
        <div className="flex flex-col gap-3">
          {sel ? (
            <div className="overflow-hidden rounded-xl ring-1 ring-border/70">
              {sel.stadium.image ? (
                <div className="relative aspect-video overflow-hidden bg-muted/40">
                  <StadiumPhoto key={sel.stadium.id} src={commonsThumb(sel.stadium.image.url, 960)} alt={sel.stadium.name} />
                  <div className="absolute right-1 bottom-1 rounded bg-black/60 px-1.5 py-0.5 text-[9px] text-white/80">
                    {sel.stadium.image.author ? `© ${sel.stadium.image.author} · ` : ""}
                    {sel.stadium.image.license ?? ""}
                  </div>
                </div>
              ) : null}
              <div className="flex flex-col gap-2 p-4">
                <div className="flex items-center gap-3">
                  {sel.team ? <img src={sel.team.badge} alt="" className="size-10" /> : null}
                  <div>
                    <div className="text-lg font-extrabold tracking-tight">{sel.stadium.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {sel.team?.name} · {sel.stadium.city}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <Mini label="Capacity" value={fmtNumber(sel.stadium.capacity)} />
                  <Mini label="Opened" value={sel.stadium.opened} />
                  <Mini label="Coordinates" value={`${sel.stadium.lat.toFixed(3)}, ${sel.stadium.lng.toFixed(3)}`} />
                </div>
                {sel.stadium.description ? <p className="text-xs leading-relaxed text-muted-foreground">{sel.stadium.description}</p> : null}
                {sel.stadium.aerialOutdated ? (
                  <p className="rounded-md bg-muted/50 px-2 py-1.5 text-[11px] text-muted-foreground ring-1 ring-border/60">
                    The map&apos;s aerial imagery was captured before this ground was finished, so it still shows construction. The photo above is current.
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-3 text-[11px] font-semibold">
                  {sel.team ? (
                    <Link href={`/clubs/${sel.team.slug}`} className="text-muted-foreground hover:text-foreground">
                      Club page with fly-in
                    </Link>
                  ) : null}
                  {sel.stadium.wikipedia ? (
                    <a href={sel.stadium.wikipedia} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground">
                      Wikipedia
                    </a>
                  ) : null}
                  {sel.stadium.image?.page ? (
                    <a href={sel.stadium.image.page} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground">
                      Photo credit
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-40 items-center justify-center rounded-xl bg-muted/30 p-6 text-center text-sm text-muted-foreground ring-1 ring-border/60">
              Pick a ground on the map or from the list below to dive onto it from above.
            </div>
          )}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {ordered.map(({ stadium, team }) => (
          <button
            key={stadium.id}
            type="button"
            onClick={() => pickFromList(stadium.id)}
            className={cn(
              "group relative overflow-hidden rounded-xl text-left ring-1 transition-all hover:-translate-y-0.5",
              selected === stadium.id ? "ring-pl-green" : "ring-border/70 hover:ring-foreground/30",
            )}
          >
            {stadium.image ? <img src={commonsThumb(stadium.image.url, 500)} alt="" className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" /> : <div className="aspect-[4/3] w-full bg-muted" />}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3 text-white">
              <div className="flex items-center gap-2">
                {team ? <img src={team.badge} alt="" className="size-6" /> : null}
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">{stadium.name}</div>
                  <div className="text-[10px] opacity-85">
                    {team?.shortName} · {fmtNumber(stadium.capacity)}
                  </div>
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

/** The selected ground's photo: held still in a fixed frame and faded in once it has loaded. */
function StadiumPhoto({ src, alt }: { src: string; alt: string }) {
  const [loaded, setLoaded] = React.useState(false);
  // A cached image can finish loading before React attaches onLoad, so check when the element mounts.
  const ref = React.useCallback((el: HTMLImageElement | null) => {
    if (el?.complete && el.naturalWidth > 0) setLoaded(true);
  }, []);
  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      onLoad={() => setLoaded(true)}
      className={cn("size-full object-cover transition-opacity duration-300", loaded ? "opacity-100" : "opacity-0")}
    />
  );
}

function Mini({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-muted/40 px-2.5 py-1.5 ring-1 ring-border/60">
      <div className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">{label}</div>
      <div className="truncate text-sm font-extrabold tabular">{value}</div>
    </div>
  );
}
