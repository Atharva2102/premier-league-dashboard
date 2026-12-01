import { GOOGLE_MAPS_API_KEY } from "@/lib/constants";

/**
 * Minimal typings for the parts of Google's 3D Maps library (`maps3d`) used here.
 * Reference: https://developers.google.com/maps/documentation/javascript/reference/3d-map
 */
export type LatLngAlt = { lat: number; lng: number; altitude: number };
export type Camera3D = { center: LatLngAlt; range: number; tilt: number; heading: number };
/** Camera for `flyCameraTo` / `flyCameraAround`, which (unlike the constructor) accept an altitude mode. */
export type CameraMove = Camera3D & { altitudeMode?: string };

export interface Map3D extends HTMLElement {
  center: LatLngAlt | null;
  range: number | null;
  tilt: number | null;
  heading: number | null;
  flyCameraTo(options: { endCamera: CameraMove; durationMillis?: number }): void;
  flyCameraAround(options: { camera: CameraMove; durationMillis?: number; repeatCount?: number }): void;
  stopCameraAnimation(): void;
}

export interface Marker3D extends HTMLElement {
  position: LatLngAlt | { lat: number; lng: number } | null;
}

/** HTML marker (`gmp-marker`): any DOM content, positioned in the 3D scene. */
export interface HtmlMarker3D extends HTMLElement {
  position: LatLngAlt | { lat: number; lng: number } | null;
  altitudeMode: string;
  anchorLeft: string;
  anchorTop: string;
}

type HtmlMarkerOptions = { position: LatLngAlt; altitudeMode?: string; anchorLeft?: string; anchorTop?: string; title?: string; collisionBehavior?: string };

export type Maps3dLibrary = {
  Map3DElement: new (
    options: Partial<Camera3D> & { mode: string; defaultUIHidden?: boolean; gestureHandling?: string; maxAltitude?: number; minTilt?: number; description?: string; fov?: number },
  ) => Map3D;
  /** Newer than the rest of the library; absent on older API versions, so callers check before use. */
  MarkerElement?: new (options: HtmlMarkerOptions) => HtmlMarker3D;
  MarkerInteractiveElement?: new (options: HtmlMarkerOptions) => HtmlMarker3D;
  Marker3DElement: new (options: { position: LatLngAlt; altitudeMode?: string; label?: string; extruded?: boolean; sizePreserved?: boolean; drawsWhenOccluded?: boolean }) => Marker3D;
  Marker3DInteractiveElement: new (options: { position: LatLngAlt; altitudeMode?: string; label?: string; title?: string; extruded?: boolean; sizePreserved?: boolean; drawsWhenOccluded?: boolean }) => Marker3D;
  MapMode: { SATELLITE: string; HYBRID: string; ROADMAP: string };
  AltitudeMode: { ABSOLUTE: string; CLAMP_TO_GROUND: string; RELATIVE_TO_GROUND: string; RELATIVE_TO_MESH: string };
  GestureHandling: { AUTO: string; COOPERATIVE: string; GREEDY: string };
};

type GoogleGlobal = { maps?: { importLibrary?: (name: string) => Promise<unknown> } };

/** Orbits forever (Google accepts Infinity for `repeatCount`). */
export const FOREVER = Number.POSITIVE_INFINITY;

/**
 * A stable compass heading per ground, so every club's intro opens from a different side instead of
 * all twenty sweeping in from the same direction.
 */
export function introHeading(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % 360;
}

/** True when a Google Maps key is configured, i.e. the photorealistic 3D map should be attempted. */
export const GOOGLE_3D_ENABLED = GOOGLE_MAPS_API_KEY.length > 0;

const CALLBACK = "__plGoogleMapsReady";
let pending: Promise<Maps3dLibrary> | null = null;

/** Loads the Maps JavaScript API once and resolves with the `maps3d` library. Rejects if it cannot load. */
export function loadMaps3d(): Promise<Maps3dLibrary> {
  if (pending) return pending;
  pending = new Promise<Maps3dLibrary>((resolve, reject) => {
    if (!GOOGLE_3D_ENABLED || typeof window === "undefined") {
      reject(new Error("Google Maps key not configured"));
      return;
    }
    const w = window as unknown as Record<string, unknown> & { google?: GoogleGlobal };
    const finish = () => {
      const importLibrary = w.google?.maps?.importLibrary;
      if (!importLibrary) {
        reject(new Error("Google Maps loaded without importLibrary"));
        return;
      }
      importLibrary("maps3d").then((lib) => resolve(lib as Maps3dLibrary), reject);
    };
    const timer = window.setTimeout(() => reject(new Error("Google Maps load timed out")), 12000);
    w[CALLBACK] = () => {
      window.clearTimeout(timer);
      finish();
    };
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_MAPS_API_KEY)}&loading=async&libraries=maps3d&v=weekly&callback=${CALLBACK}`;
    script.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error("Google Maps script failed to load"));
    };
    document.head.append(script);
  });
  // A failed load stays failed for the page's lifetime: every map then uses the fallback straight away.
  pending.catch(() => {});
  return pending;
}

/** Records that Google 3D cannot be used on this page, so later maps skip straight to the fallback. */
function markUnavailable() {
  pending = Promise.reject(new Error("Google 3D Maps did not start"));
  pending.catch(() => {});
}

/**
 * Google gives no event when a key is rejected (the element just shows an error panel), so a map only
 * counts as working once it reports a steady, fully drawn frame. Resolves false if that never happens.
 */
export function whenSteady(map: Map3D, timeoutMs = 10000): Promise<boolean> {
  return new Promise((resolve) => {
    const done = (ok: boolean) => {
      window.clearTimeout(timer);
      map.removeEventListener("gmp-steadychange", onSteady);
      map.removeEventListener("gmp-error", onError);
      if (!ok) markUnavailable();
      resolve(ok);
    };
    const onSteady = (e: Event) => {
      if ((e as Event & { isSteady?: boolean }).isSteady) done(true);
    };
    const onError = () => done(false);
    const timer = window.setTimeout(() => done(false), timeoutMs);
    map.addEventListener("gmp-steadychange", onSteady);
    map.addEventListener("gmp-error", onError);
  });
}
