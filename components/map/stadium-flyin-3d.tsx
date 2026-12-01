"use client";

import * as React from "react";
import { FOREVER, loadMaps3d, whenSteady, type Camera3D, type CameraMove, type HtmlMarker3D, type Map3D } from "./google-3d";

type Props = {
  lat: number;
  lng: number;
  /** Compass direction the final shot looks towards; varied per ground so the intros differ. */
  heading?: number;
  /** Club crest floated above the stand once the camera arrives, as in a broadcast stadium intro. */
  badge?: string | null;
  /** Ground name, shown under the floating crest and used as the map's accessible description. */
  name?: string;
  className?: string;
  /** Called once the camera has arrived over the ground. */
  onSettled?: () => void;
  /** Called if the 3D map cannot start (bad key, blocked script, no WebGL) so the caller can fall back. */
  onUnavailable: () => void;
};

// Shot values, in metres and degrees. Wide: high and oblique, the horizon in frame. Close: a low
// three-quarter view of the bowl, near enough to read the stands, far enough to keep the streets around it.
const WIDE = { range: 2600, tilt: 72, swing: -80 };
const CLOSE = { range: 520, tilt: 63, lift: 25 };
const SWEEP_MS = 7500;
const LAP_MS = 100000;

/** Builds the floating crest: badge over a name tag, anchored at its bottom centre. Hidden until shown. */
function crestNode(badge: string, name: string | undefined): HTMLDivElement {
  const wrap = document.createElement("div");
  wrap.style.cssText =
    "display:flex;flex-direction:column;align-items:center;gap:6px;opacity:0;transform:translateY(12px) scale(.92);transition:opacity 700ms ease,transform 900ms cubic-bezier(.2,.8,.2,1);pointer-events:none";
  const img = document.createElement("img");
  img.src = badge;
  img.alt = "";
  img.width = 72;
  img.height = 72;
  img.style.cssText = "width:72px;height:72px;object-fit:contain;filter:drop-shadow(0 8px 18px rgba(0,0,0,.55))";
  wrap.append(img);
  if (name) {
    const tag = document.createElement("div");
    tag.textContent = name;
    tag.style.cssText =
      "font:800 13px/1.1 system-ui,sans-serif;letter-spacing:.02em;color:#fff;background:rgba(13,6,18,.72);padding:5px 10px;border-radius:999px;box-shadow:0 0 0 1px rgba(255,255,255,.18);white-space:nowrap;backdrop-filter:blur(6px)";
    wrap.append(tag);
  }
  return wrap;
}

/**
 * The broadcast-style stadium intro on Google's photorealistic 3D imagery: open on a wide, high shot
 * of the neighbourhood, sweep down and in towards the ground, raise the club crest over it, then hold a
 * slow orbit.
 */
export function StadiumFlyIn3D({ lat, lng, heading = 0, badge, name, className, onSettled, onUnavailable }: Props) {
  const host = React.useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = React.useState(false);
  // Callbacks are read through refs so a parent re-render never restarts the shot.
  const settled = React.useRef(onSettled);
  const unavailable = React.useRef(onUnavailable);
  React.useEffect(() => {
    settled.current = onSettled;
    unavailable.current = onUnavailable;
  });

  React.useEffect(() => {
    let cancelled = false;
    let map: Map3D | null = null;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    loadMaps3d()
      .then(async (lib) => {
        if (cancelled || !host.current) return;
        const ground = lib.AltitudeMode.RELATIVE_TO_GROUND;
        const target = { lat, lng, altitude: 0 };
        // Camera targets are measured from the ground, not sea level, so hillside grounds frame the same.
        const close: CameraMove = { center: { ...target, altitude: CLOSE.lift }, range: CLOSE.range, tilt: CLOSE.tilt, heading, altitudeMode: ground };
        const wide: Camera3D = { center: target, range: WIDE.range, tilt: WIDE.tilt, heading: heading + WIDE.swing };
        const start: Camera3D = reduceMotion ? { center: target, range: CLOSE.range, tilt: CLOSE.tilt, heading } : wide;

        map = new lib.Map3DElement({
          ...start,
          mode: lib.MapMode.SATELLITE,
          defaultUIHidden: true,
          description: name ? `Aerial view of ${name}` : "Aerial view of the stadium",
        });
        map.style.width = "100%";
        map.style.height = "100%";
        // The hero is a title card, not an explorable map: page scrolling must pass straight through it.
        map.style.pointerEvents = "none";
        host.current.append(map);

        let crest: HTMLDivElement | null = null;
        if (badge && lib.MarkerElement) {
          try {
            const marker: HtmlMarker3D = new lib.MarkerElement({ position: { lat, lng, altitude: 70 }, altitudeMode: ground });
            crest = crestNode(badge, name);
            marker.append(crest);
            map.append(marker);
          } catch {
            // The crest is decoration; the intro works without it.
            crest = null;
          }
        }
        const showCrest = () => {
          if (!crest) return;
          crest.style.opacity = "1";
          crest.style.transform = "none";
        };

        const ok = await whenSteady(map);
        if (cancelled) return;
        if (!ok) {
          unavailable.current();
          return;
        }
        setVisible(true);
        if (reduceMotion) {
          showCrest();
          settled.current?.();
          return;
        }
        const active = map;
        active.addEventListener(
          "gmp-animationend",
          () => {
            if (cancelled) return;
            showCrest();
            settled.current?.();
            active.flyCameraAround({ camera: close, durationMillis: LAP_MS, repeatCount: FOREVER });
          },
          { once: true },
        );
        active.flyCameraTo({ endCamera: close, durationMillis: SWEEP_MS });
      })
      .catch(() => {
        if (!cancelled) unavailable.current();
      });

    return () => {
      cancelled = true;
      try {
        map?.stopCameraAnimation();
      } catch {
        // The element may already be torn down.
      }
      map?.remove();
    };
  }, [lat, lng, heading, badge, name]);

  return (
    <div className={className}>
      <div ref={host} className="size-full transition-opacity duration-700" style={{ opacity: visible ? 1 : 0, background: "#070309" }} />
    </div>
  );
}
