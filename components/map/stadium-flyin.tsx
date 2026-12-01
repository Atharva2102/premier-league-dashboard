"use client";

import * as React from "react";
import Map, { type MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { SATELLITE_STYLE, useWebglSupported } from "./map-style";

type Props = {
  lat: number;
  lng: number;
  /** Final zoom once the camera has settled on the ground. */
  zoom?: number;
  /** Fallback photo when WebGL is unavailable. */
  fallbackImage?: string | null;
  className?: string;
  /** Called once the fly-in has finished. */
  onSettled?: () => void;
};

/**
 * Keyless version of the stadium intro: open a few miles out, sweep in onto the stadium and keep
 * slowly orbiting it. The imagery is flat, so the tilt is kept moderate to avoid smearing. Uses MapLibre + Esri satellite tiles, so no API key is needed.
 */
export function StadiumFlyIn({ lat, lng, zoom = 16.7, fallbackImage, className, onSettled }: Props) {
  const mapRef = React.useRef<MapRef | null>(null);
  const supported = useWebglSupported();
  const orbit = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (orbit.current) cancelAnimationFrame(orbit.current);
    };
  }, []);

  const startOrbit = React.useCallback(() => {
    const map = mapRef.current?.getMap();
    if (!map) return;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = t - last;
      last = t;
      map.setBearing(map.getBearing() + dt * 0.003);
      orbit.current = requestAnimationFrame(tick);
    };
    orbit.current = requestAnimationFrame(tick);
  }, []);

  const [visible, setVisible] = React.useState(false);

  const onLoad = React.useCallback(() => {
    const map = mapRef.current?.getMap();
    if (!map) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Start only once the opening frame's tiles are drawn, so the shot never begins on blank or blurry imagery.
    map.once("idle", () => {
      setVisible(true);
      if (reduceMotion) {
        map.jumpTo({ center: [lng, lat], zoom, pitch: 40, bearing: 20 });
        onSettled?.();
        return;
      }
      map.once("moveend", () => {
        onSettled?.();
        startOrbit();
      });
      map.flyTo({
        center: [lng, lat],
        zoom,
        pitch: 46,
        bearing: 20,
        duration: 7000,
        curve: 1.25,
        easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
        essential: true,
      });
    });
  }, [lat, lng, zoom, onSettled, startOrbit]);

  if (supported === false) {
    return (
      <div className={className}>
        {fallbackImage ? (
          <img src={fallbackImage} alt="" className="kenburns size-full object-cover" />
        ) : (
          <div className="size-full bg-pl-purple-deep" />
        )}
      </div>
    );
  }

  return (
    <div className={className}>
      {supported ? (
        <Map
          ref={mapRef}
          mapStyle={SATELLITE_STYLE}
          initialViewState={{ longitude: lng - 0.012, latitude: lat - 0.006, zoom: 12.6, pitch: 30, bearing: -40 }}
          onLoad={onLoad}
          attributionControl={false}
          interactive={false}
          dragRotate={false}
          scrollZoom={false}
          style={{ width: "100%", height: "100%", opacity: visible ? 1 : 0, transition: "opacity 600ms ease" }}
          reuseMaps={false}
        />
      ) : null}
      <div className="pointer-events-none absolute right-2 bottom-1 z-10 text-[9px] text-white/60">Imagery © Esri, Maxar, Earthstar Geographics</div>
    </div>
  );
}
