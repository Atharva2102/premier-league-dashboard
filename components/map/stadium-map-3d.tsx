"use client";

import * as React from "react";
import { FOREVER, introHeading, loadMaps3d, whenSteady, type Camera3D, type CameraMove, type Map3D, type Maps3dLibrary } from "./google-3d";
import type { StadiumWithTeam } from "./stadium-map";
import { cn } from "@/lib/utils";

const OVERVIEW: Camera3D = { center: { lat: 53.0, lng: -1.7, altitude: 0 }, range: 900000, tilt: 0, heading: 0 };

function closeUp(lib: Maps3dLibrary, id: string, lat: number, lng: number): CameraMove {
  return { center: { lat, lng, altitude: 25 }, range: 600, tilt: 63, heading: introHeading(id), altitudeMode: lib.AltitudeMode.RELATIVE_TO_GROUND };
}

/** A round crest pin. Selection is shown with a ring, toggled via `data-selected`. */
function pinNode(badge: string | null, label: string): HTMLDivElement {
  const el = document.createElement("div");
  el.dataset.pin = "";
  el.style.cssText =
    "display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:999px;background:rgba(13,6,18,.82);box-shadow:0 0 0 2px rgba(255,255,255,.7),0 6px 16px rgba(0,0,0,.5);cursor:pointer;transition:transform 200ms ease,box-shadow 200ms ease";
  if (badge) {
    const img = document.createElement("img");
    img.src = badge;
    img.alt = label;
    img.style.cssText = "width:28px;height:28px;object-fit:contain";
    el.append(img);
  } else {
    el.textContent = label.slice(0, 3).toUpperCase();
    el.style.font = "800 11px system-ui,sans-serif";
    el.style.color = "#fff";
  }
  return el;
}

function markPin(el: HTMLElement, selected: boolean) {
  el.style.transform = selected ? "scale(1.18)" : "";
  el.style.boxShadow = selected ? "0 0 0 3px #00ff85,0 6px 16px rgba(0,0,0,.5)" : "0 0 0 2px rgba(255,255,255,.7),0 6px 16px rgba(0,0,0,.5)";
}

type Props = {
  items: StadiumWithTeam[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
  /** Called if the 3D map cannot start so the caller can fall back to the satellite map. */
  onUnavailable: () => void;
};

/** All 20 grounds on Google's photorealistic 3D map. Selecting one flies down to it and orbits. */
export function StadiumMap3D({ items, selectedId, onSelect, className, onUnavailable }: Props) {
  const host = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<Map3D | null>(null);
  const libRef = React.useRef<Maps3dLibrary | null>(null);
  const pins = React.useRef(new Map<string, HTMLElement>());
  const [ready, setReady] = React.useState(false);
  // Bumped on every camera move, so a stale "arrived" event never starts an orbit after Reset.
  const flight = React.useRef(0);
  const select = React.useRef(onSelect);
  const unavailable = React.useRef(onUnavailable);
  const initialItems = React.useRef(items);
  React.useEffect(() => {
    select.current = onSelect;
    unavailable.current = onUnavailable;
  });

  React.useEffect(() => {
    let cancelled = false;
    let map: Map3D | null = null;
    const pinMap = pins.current;
    loadMaps3d()
      .then(async (lib) => {
        if (cancelled || !host.current) return;
        map = new lib.Map3DElement({
          ...OVERVIEW,
          mode: lib.MapMode.SATELLITE,
          defaultUIHidden: true,
          // The map sits mid-page: wheel and one-finger drags must keep scrolling the page.
          gestureHandling: lib.GestureHandling.COOPERATIVE,
          description: "3D map of every Premier League ground",
        });
        map.style.width = "100%";
        map.style.height = "100%";
        host.current.append(map);
        const ok = await whenSteady(map);
        if (cancelled) return;
        if (!ok) {
          unavailable.current();
          return;
        }
        // Pins are a convenience on top of the card list below the map, so a pin that fails to build is skipped.
        for (const { stadium, team } of initialItems.current) {
          try {
            const position = { lat: stadium.lat, lng: stadium.lng, altitude: 60 };
            if (lib.MarkerInteractiveElement) {
              const marker = new lib.MarkerInteractiveElement({ position, altitudeMode: lib.AltitudeMode.RELATIVE_TO_GROUND, anchorTop: "-50%", title: stadium.name });
              const pin = pinNode(team?.badge ?? null, team?.shortName ?? stadium.name);
              marker.append(pin);
              pinMap.set(stadium.id, pin);
              marker.addEventListener("gmp-click", () => select.current(stadium.id));
              map.append(marker);
            } else {
              const marker = new lib.Marker3DInteractiveElement({
                position,
                altitudeMode: lib.AltitudeMode.RELATIVE_TO_GROUND,
                label: team?.shortName ?? stadium.name,
                title: stadium.name,
                extruded: true,
                sizePreserved: true,
              });
              marker.addEventListener("gmp-click", () => select.current(stadium.id));
              map.append(marker);
            }
          } catch {
            // Skip this pin.
          }
        }
        libRef.current = lib;
        mapRef.current = map;
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) unavailable.current();
      });
    return () => {
      cancelled = true;
      mapRef.current = null;
      pinMap.clear();
      try {
        map?.stopCameraAnimation();
      } catch {
        // The element may already be torn down.
      }
      map?.remove();
    };
  }, []);

  React.useEffect(() => {
    for (const [id, el] of pins.current) markPin(el, id === selectedId);
    const map = mapRef.current;
    const lib = libRef.current;
    if (!ready || !map || !lib || !selectedId) return;
    const target = initialItems.current.find((i) => i.stadium.id === selectedId);
    if (!target) return;
    const camera = closeUp(lib, target.stadium.id, target.stadium.lat, target.stadium.lng);
    const id = ++flight.current;
    const orbit = () => {
      if (flight.current === id) map.flyCameraAround({ camera, durationMillis: 100000, repeatCount: FOREVER });
    };
    map.addEventListener("gmp-animationend", orbit, { once: true });
    map.flyCameraTo({ endCamera: camera, durationMillis: 5500 });
    return () => map.removeEventListener("gmp-animationend", orbit);
  }, [selectedId, ready]);

  const reset = () => {
    const map = mapRef.current;
    if (!map) return;
    flight.current++;
    map.stopCameraAnimation();
    map.flyCameraTo({ endCamera: OVERVIEW, durationMillis: 3000 });
  };

  return (
    <div className={cn("relative", className)} style={{ background: "#070309" }}>
      <div ref={host} className="size-full transition-opacity duration-700" style={{ opacity: ready ? 1 : 0 }} />
      {ready ? (
        <button
          type="button"
          onClick={reset}
          className="absolute top-2 left-2 z-10 rounded-md bg-background/80 px-2 py-1 text-[11px] font-semibold ring-1 ring-border backdrop-blur hover:bg-background"
        >
          Reset view
        </button>
      ) : null}
    </div>
  );
}
