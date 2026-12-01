/**
 * Colours for plotting two clubs against each other (shot maps, xG race, stat bars).
 *
 * Club colours are brand colours, so they are used as-is where possible, but a match chart has to pass the
 * same checks as any two-series chart (see the dataviz skill's validator):
 *   - normal-vision separation: OKLab ΔE ≥ 15
 *   - colour-vision-deficiency separation: ΔE ≥ 8 under simulated protan, deutan and tritan vision
 *   - contrast: ≥ 3:1 against the card surface (dark navy or red on the dark theme would vanish)
 * Too-dark (or, in light mode, too-light) colours are moved in lightness only, keeping their hue. If the away
 * colour still clashes, it falls back to the away secondary, then a neutral. Each side is also always named
 * (badge / abbreviation), so identity never rests on colour alone.
 */

type RGB = [number, number, number];

const SURFACE = { dark: "#150a1c", light: "#ffffff" } as const;
const NORMAL_MIN = 15;
const CVD_MIN = 8;
const CONTRAST_MIN = 3;

function parseHex(hex: string): RGB | null {
  const m = hex.trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function linearToOklab([r, g, b]: RGB): RGB {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

function oklabToLinear([L, a, b]: RGB): RGB {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const linearOf = (hex: string): RGB | null => {
  const c = parseHex(hex);
  return c ? [toLinear(c[0]), toLinear(c[1]), toLinear(c[2])] : null;
};
const hexOf = (lin: RGB) =>
  "#" +
  lin
    .map((c) =>
      Math.round(clamp01(toGamma(clamp01(c))) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

// Machado et al. (2009) full-severity simulation matrices, applied in linear RGB.
const CVD: Record<"protan" | "deutan" | "tritan", number[][]> = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritan: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};
const simulate = (c: RGB, m: number[][]): RGB => [0, 1, 2].map((i) => clamp01(m[i][0] * c[0] + m[i][1] * c[1] + m[i][2] * c[2])) as RGB;

const deltaE = (a: RGB, b: RGB) => {
  const x = linearToOklab(a);
  const y = linearToOklab(b);
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) * 100;
};

/** Worst-case separation of two colours: normal vision and each simulated deficiency. */
export function separation(a: string, b: string): { normal: number; cvd: number } {
  const x = linearOf(a);
  const y = linearOf(b);
  if (!x || !y) return { normal: Infinity, cvd: Infinity };
  return { normal: deltaE(x, y), cvd: Math.min(...Object.values(CVD).map((m) => deltaE(simulate(x, m), simulate(y, m)))) };
}

const luminance = (lin: RGB) => 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
export function contrastRatio(a: string, b: string): number {
  const x = linearOf(a);
  const y = linearOf(b);
  if (!x || !y) return 1;
  const [hi, lo] = [luminance(x), luminance(y)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
}

/** Moves a colour's OKLab lightness (hue and chroma kept, clipped to sRGB) until it reaches 3:1 on the surface. */
export function readableOn(hex: string, mode: keyof typeof SURFACE): string {
  const lin = linearOf(hex);
  if (!lin) return hex;
  const surface = SURFACE[mode];
  if (contrastRatio(hex, surface) >= CONTRAST_MIN) return hex.toLowerCase();
  const [L, a, b] = linearToOklab(lin);
  const step = mode === "dark" ? 0.01 : -0.01;
  for (let l = L + step; l > 0 && l < 1; l += step) {
    const candidate = hexOf(oklabToLinear([l, a, b]));
    if (contrastRatio(candidate, surface) >= CONTRAST_MIN) return candidate;
  }
  return mode === "dark" ? "#e8e8ee" : "#333333";
}

const NEUTRAL = { dark: "#e8e8ee", light: "#4b4f56" } as const;

function pairFor(home: { chart: string }, away: { chart: string; secondary: string; primary?: string }, mode: keyof typeof SURFACE): { home: string; away: string } {
  const h = readableOn(home.chart, mode);
  const candidates = [away.chart, away.secondary, away.primary, NEUTRAL[mode], "#9aa0a6"].filter((c): c is string => Boolean(c)).map((c) => readableOn(c, mode));
  const ok = (c: string) => {
    const s = separation(h, c);
    return s.normal >= NORMAL_MIN && s.cvd >= CVD_MIN;
  };
  const pick = candidates.find(ok) ?? [...candidates].sort((p, q) => Math.min(separation(h, q).normal, separation(h, q).cvd * 2) - Math.min(separation(h, p).normal, separation(h, p).cvd * 2))[0];
  return { home: h, away: pick };
}

export type MatchColors = {
  /** CSS colours that follow the theme (`light-dark(...)`); use for fills, strokes and swatches. */
  home: string;
  away: string;
  /** The underlying hex values per theme, for tests and server-rendered images. */
  dark: { home: string; away: string };
  light: { home: string; away: string };
};

export function matchColors(home: { chart: string }, away: { chart: string; secondary: string; primary?: string }): MatchColors {
  const dark = pairFor(home, away, "dark");
  const light = pairFor(home, away, "light");
  return { home: `light-dark(${light.home}, ${dark.home})`, away: `light-dark(${light.away}, ${dark.away})`, dark, light };
}
