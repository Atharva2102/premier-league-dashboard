import { useSyncExternalStore } from "react";
import { setWorkerUrl, type StyleSpecification } from "maplibre-gl";

// MapLibre resolves its worker relative to the bundle URL, which Turbopack rewrites. Serve the copy in
// public/ instead (copied from node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs, v6.18.0).
if (typeof window !== "undefined") setWorkerUrl("/maplibre-gl-worker.mjs");

/** Esri World Imagery raster tiles (free with attribution) on a plain dark background. */
export const SATELLITE_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    satellite: {
      type: "raster",
      tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
      tileSize: 256,
      maxzoom: 19,
      attribution:
        'Imagery © <a href="https://www.esri.com/">Esri</a>, Maxar, Earthstar Geographics, and the GIS User Community',
    },
  },
  layers: [
    { id: "bg", type: "background", paint: { "background-color": "#070309" } },
    { id: "satellite", type: "raster", source: "satellite", paint: { "raster-fade-duration": 300 } },
  ],
};

let cached: boolean | null = null;

export function webglSupported(): boolean {
  if (typeof window === "undefined") return false;
  if (cached !== null) return cached;
  try {
    const c = document.createElement("canvas");
    cached = Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    cached = false;
  }
  return cached;
}

const noop = () => () => {};

/** null on the server and during hydration, then the (memoised) WebGL capability. */
export function useWebglSupported(): boolean | null {
  return useSyncExternalStore(noop, webglSupported, () => null);
}
