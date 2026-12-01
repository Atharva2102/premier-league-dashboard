"use client";

import * as React from "react";
import Map, { Marker, type MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { SATELLITE_STYLE, useWebglSupported } from "./map-style";
import type { Stadium } from "@/lib/data/types";
import type { TeamLite } from "@/lib/lite";
import { fmtNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export type StadiumWithTeam = { stadium: Stadium; team: TeamLite | null };

/** All 20 grounds on one satellite map. Click a pin (or a card) to dive onto that stadium. */
export function StadiumMap({ items, selectedId, onSelect, className }: { items: StadiumWithTeam[]; selectedId: string | null; onSelect: (id: string) => void; className?: string }) {
  const mapRef = React.useRef<MapRef | null>(null);
  const supported = useWebglSupported();

  React.useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!map || !selectedId) return;
    const target = items.find((i) => i.stadium.id === selectedId);
    if (!target) return;
    map.flyTo({ center: [target.stadium.lng, target.stadium.lat], zoom: 16.6, pitch: 46, bearing: 20, duration: 4500, essential: true, curve: 1.4 });
  }, [selectedId, items]);

  const reset = () => mapRef.current?.getMap()?.flyTo({ center: [-1.6, 53.2], zoom: 5.4, pitch: 0, bearing: 0, duration: 2500, essential: true });

  if (supported === false) {
    return (
      <div className={cn("flex items-center justify-center bg-pl-purple-deep text-sm text-white/70", className)}>
        WebGL is unavailable in this browser, so the satellite map cannot render.
      </div>
    );
  }
  return (
    <div className={cn("relative", className)}>
      {supported ? (
        <Map
          ref={mapRef}
          mapStyle={SATELLITE_STYLE}
          initialViewState={{ longitude: -1.6, latitude: 53.2, zoom: 5.4 }}
          style={{ width: "100%", height: "100%" }}
          attributionControl={false}
          maxZoom={18.5}
        >
          {items.map(({ stadium, team }) => (
            <Marker key={stadium.id} longitude={stadium.lng} latitude={stadium.lat} anchor="center" onClick={() => onSelect(stadium.id)}>
              <button
                type="button"
                title={`${stadium.name} · ${fmtNumber(stadium.capacity)} capacity`}
                className={cn(
                  "flex size-9 cursor-pointer items-center justify-center rounded-full bg-background/85 ring-2 backdrop-blur transition-transform hover:scale-110",
                  selectedId === stadium.id ? "ring-pl-green scale-110" : "ring-white/60",
                )}
              >
                {team ? <img src={team.badge} alt={team.name} className="size-6" /> : <span className="size-2 rounded-full bg-pl-pink" />}
              </button>
            </Marker>
          ))}
        </Map>
      ) : null}
      <button
        type="button"
        onClick={reset}
        className="absolute top-2 left-2 z-10 rounded-md bg-background/80 px-2 py-1 text-[11px] font-semibold ring-1 ring-border backdrop-blur hover:bg-background"
      >
        Reset view
      </button>
      <div className="pointer-events-none absolute right-2 bottom-1 z-10 text-[9px] text-white/60">Imagery © Esri, Maxar, Earthstar Geographics</div>
    </div>
  );
}
