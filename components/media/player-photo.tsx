"use client";

import * as React from "react";
import { getImageProps } from "next/image";
import { playerPhotoChain } from "@/lib/data/images";
import { cn } from "@/lib/utils";

type Props = {
  src: string;
  name: string;
  size?: number;
  className?: string;
  rounded?: boolean;
  priority?: boolean;
  style?: React.CSSProperties;
};

const SILHOUETTE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 250"><circle cx="125" cy="92" r="46" fill="rgba(255,255,255,0.18)"/><path d="M40 250c0-60 38-96 85-96s85 36 85 96z" fill="rgba(255,255,255,0.18)"/></svg>',
  );

/**
 * Player headshot. Tries the current-season photo first, then the other sizes and the older photo
 * library, and only shows a silhouette when the Premier League has no picture of the player at all.
 */
export function PlayerPhoto({ src, name, size = 64, className, rounded = false, priority, style }: Props) {
  const chain = React.useMemo(() => playerPhotoChain(src), [src]);
  // How many sources have failed so far, remembered per `src` so a recycled card starts again from the top.
  const [state, setState] = React.useState({ src, failed: 0 });
  const failed = state.src === src ? state.failed : 0;
  const current = chain[failed] ?? null;
  const fail = React.useCallback(() => setState((s) => ({ src, failed: (s.src === src ? s.failed : 0) + 1 })), [src]);
  // An image that errors before hydration never fires onError in React, so check its state when the ref attaches.
  const ref = React.useCallback(
    (el: HTMLImageElement | null) => {
      if (el && el.complete && el.naturalWidth === 0 && !el.src.startsWith("data:")) fail();
    },
    [fail],
  );
  // The CDN only serves large PNGs, so headshots go through the Next image optimiser (WebP at the displayed size).
  const optimised = current ? getImageProps({ src: current, alt: name, width: size, height: size }).props : null;
  return (
    <img
      // A new element per source, so the ref check and onError always refer to the source being tried.
      key={current ?? "silhouette"}
      ref={ref}
      src={optimised ? optimised.src : SILHOUETTE}
      srcSet={optimised?.srcSet}
      alt={name}
      width={size}
      height={size}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={fail}
      className={cn("shrink-0 object-cover object-top", rounded && "rounded-full bg-muted", className)}
      style={{ width: size, height: size, ...style }}
    />
  );
}
