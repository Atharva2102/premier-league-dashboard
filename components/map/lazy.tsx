"use client";

import dynamic from "next/dynamic";

const Placeholder = ({ className }: { className?: string }) => <div className={className} style={{ background: "#070309" }} />;

/** MapLibre touches `window`, so the map components are loaded client-side only. */
export const LazyStadiumFlyIn = dynamic(() => import("./stadium-flyin").then((m) => m.StadiumFlyIn), {
  ssr: false,
  loading: () => <Placeholder className="absolute inset-0" />,
});

export const LazyStadiumFlyIn3D = dynamic(() => import("./stadium-flyin-3d").then((m) => m.StadiumFlyIn3D), {
  ssr: false,
  loading: () => <Placeholder className="absolute inset-0" />,
});

export const LazyStadiumMap3D = dynamic(() => import("./stadium-map-3d").then((m) => m.StadiumMap3D), {
  ssr: false,
  loading: () => <Placeholder className="h-[480px] w-full rounded-xl" />,
});

export const LazyStadiumMap = dynamic(() => import("./stadium-map").then((m) => m.StadiumMap), {
  ssr: false,
  loading: () => <Placeholder className="h-[480px] w-full rounded-xl" />,
});
