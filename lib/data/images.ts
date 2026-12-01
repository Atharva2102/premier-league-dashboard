import { FPL_SHIRTS, PL_RESOURCES } from "@/lib/constants";

/** Club badge as SVG (classic style). `code` is the Premier League / FPL club code, e.g. 3 for Arsenal. */
export function badgeUrl(code: number) {
  return `${PL_RESOURCES}/premierleague/badges/t${code}.svg`;
}

/** Club badge in the 2025 brand refresh style. */
export function badgeAltUrl(code: number) {
  return `${PL_RESOURCES}/premierleague25/badges/${code}.svg`;
}

/** 50px PNG badge (fast for tables). */
export function badgePngUrl(code: number, size: 50 | 70 | 100 = 50) {
  return `${PL_RESOURCES}/premierleague/badges/${size}/t${code}.png`;
}

/** Full-size PNG badge, for places that cannot render SVG (share cards). */
export function badgeLargeUrl(code: number) {
  return `${PL_RESOURCES}/premierleague/badges/t${code}@x2.png`;
}

/** Outfield kit image from the FPL CDN. */
export function kitUrl(code: number, gk = false) {
  return `${FPL_SHIRTS}/shirt_${code}${gk ? "_1" : ""}-220.webp`;
}

/**
 * Player headshot. `code` is the player's Premier League photo code (FPL `element.code`).
 * The 2025 photo library (`premierleague25`) has this season's kit and covers far more players than the
 * older one, which still shows many players at a previous club. It only serves 500x500, 110x140 and 40x40.
 */
export function playerPhotoUrl(code: number, size: "500x500" | "110x140" | "40x40" = "500x500") {
  return `${PL_RESOURCES}/premierleague25/photos/players/${size}/${code}.png`;
}

/** Headshot from the older photo library; kept as a last resort for players missing from the new one. */
export function legacyPlayerPhotoUrl(code: number) {
  return `${PL_RESOURCES}/premierleague/photos/players/250x250/p${code}.png`;
}

/**
 * Every source worth trying for a headshot, best first: the requested size, the other current-season
 * size, then the older library. A URL that is not a Premier League headshot is returned on its own.
 */
export function playerPhotoChain(src: string): string[] {
  const m = /\/photos\/players\/[^/]+\/p?(\d+)\.png$/.exec(src);
  if (!m) return [src];
  const code = Number(m[1]);
  return Array.from(new Set([src, playerPhotoUrl(code, "500x500"), playerPhotoUrl(code, "110x140"), legacyPlayerPhotoUrl(code)]));
}

/**
 * A stadium photo at one of its standard widths (the stored URLs are 1920 px). Works for Wikimedia Commons
 * thumbnails (`/1920px-name.jpg`) and for local copies in `public/stadiums/` (`/stadiums/{id}-1920.jpg`).
 */
export function commonsThumb(url: string, width: 500 | 960 | 1920) {
  if (url.startsWith("/stadiums/")) return url.replace(/-\d+\.jpg$/, `-${width}.jpg`);
  return url.replace(/\/\d+px-/, `/${width}px-`);
}

/** ESPN team logo (fallback). */
export function espnLogoUrl(espnId: string) {
  return `https://a.espncdn.com/i/teamlogos/soccer/500/${espnId}.png`;
}
