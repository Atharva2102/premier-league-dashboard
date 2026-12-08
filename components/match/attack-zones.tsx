import type { AttackZones as Zones } from "@/lib/data/types";
import type { TeamLite } from "@/lib/lite";
import { contrastRatio, type MatchColors } from "@/lib/colors";

const W = 105;
const H = 68;
const LANES = [H / 6, H / 2, (5 * H) / 6];

/** White or near-black text, whichever reads better on the team colour, per theme. */
function textOn(colors: MatchColors, side: "home" | "away") {
  const pick = (hex: string) => (contrastRatio(hex, "#ffffff") >= contrastRatio(hex, "#0d0612") ? "#ffffff" : "#0d0612");
  return `light-dark(${pick(colors.light[side])}, ${pick(colors.dark[side])})`;
}

/**
 * FotMob-style attacking zones on a dark horizontal pitch: the home side attacks to the right, the away side to the
 * left. One tapered arrow per flank, fading in from halfway to a solid tip, its length scaled by the share; the share
 * sits in a team-colour pill by the halfway line. The home side's left is the top of the pitch; the away side's left
 * is the bottom, as it faces the other way.
 */
export function AttackZones({ zones, home, away, colors }: { zones: { home: Zones; away: Zones }; home: TeamLite; away: TeamLite; colors: MatchColors }) {
  const homeLanes = [zones.home.left, zones.home.centre, zones.home.right];
  const awayLanes = [zones.away.right, zones.away.centre, zones.away.left];
  const line = { fill: "none", stroke: "currentColor", strokeOpacity: 0.22, strokeWidth: 0.35 } as const;
  return (
    <figure className="mx-auto flex w-full max-w-xl flex-col gap-2">
      <svg
        viewBox={`-1 -1 ${W + 2} ${H + 2}`}
        className="block w-full text-foreground"
        role="img"
        aria-label={`Attacking zones. ${home.name}: left ${zones.home.left}%, centre ${zones.home.centre}%, right ${zones.home.right}%. ${away.name}: left ${zones.away.left}%, centre ${zones.away.centre}%, right ${zones.away.right}%.`}
      >
        <defs>
          {(["home", "away"] as const).map((side) => (
            <linearGradient key={side} id={`zone-${side}`} x1={side === "home" ? 0 : 1} x2={side === "home" ? 1 : 0} y1={0} y2={0}>
              <stop offset="0%" style={{ stopColor: colors[side] }} stopOpacity={0.05} />
              <stop offset="55%" style={{ stopColor: colors[side] }} stopOpacity={0.45} />
              <stop offset="100%" style={{ stopColor: colors[side] }} stopOpacity={0.95} />
            </linearGradient>
          ))}
        </defs>
        <rect x={-0.5} y={-0.5} width={W + 1} height={H + 1} rx={3} className="fill-muted/60" stroke="currentColor" strokeOpacity={0.22} strokeWidth={0.5} />
        <line x1={W / 2} x2={W / 2} y1={0} y2={H} {...line} />
        <circle cx={W / 2} cy={H / 2} r={9.15} {...line} />
        <rect x={0} y={(H - 40.32) / 2} width={16.5} height={40.32} {...line} />
        <rect x={W - 16.5} y={(H - 40.32) / 2} width={16.5} height={40.32} {...line} />
        <rect x={0} y={(H - 18.32) / 2} width={5.5} height={18.32} {...line} />
        <rect x={W - 5.5} y={(H - 18.32) / 2} width={5.5} height={18.32} {...line} />
        {LANES.map((cy, i) => (
          <g key={i}>
            <Arrow cy={cy} pct={homeLanes[i]} dir={1} fill="url(#zone-home)" pill={colors.home} text={textOn(colors, "home")} />
            <Arrow cy={cy} pct={awayLanes[i]} dir={-1} fill="url(#zone-away)" pill={colors.away} text={textOn(colors, "away")} />
          </g>
        ))}
      </svg>
      <figcaption className="flex justify-between text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <img src={away.badge} alt="" className="size-4" /> ← {away.abbr} attack
        </span>
        <span className="inline-flex items-center gap-1.5">
          {home.abbr} attack → <img src={home.badge} alt="" className="size-4" />
        </span>
      </figcaption>
    </figure>
  );
}

/** A tag-shaped arrow: flat at halfway, a pointed tip; the gradient runs along it (objectBoundingBox). */
function Arrow({ cy, pct, dir, fill, pill, text }: { cy: number; pct: number; dir: 1 | -1; fill: string; pill: string; text: string }) {
  const start = W / 2 + dir * 1.2;
  const len = 10 + (pct / 100) * 62;
  const tip = start + dir * len;
  const h = 7.5;
  const point = 4;
  const pts = [
    [start, cy - h / 2],
    [tip - dir * point, cy - h / 2],
    [tip, cy],
    [tip - dir * point, cy + h / 2],
    [start, cy + h / 2],
  ]
    .map(([px, py]) => `${px.toFixed(2)},${py.toFixed(2)}`)
    .join(" ");
  const pw = 10.5;
  const ph = 4.6;
  const px = start + dir * (pw / 2 + 0.8);
  return (
    <g>
      <polygon points={pts} fill={fill} />
      <rect x={px - pw / 2} y={cy - ph / 2} width={pw} height={ph} rx={ph / 2} style={{ fill: pill }} />
      <text x={px} y={cy + 1.05} textAnchor="middle" style={{ fill: text }} fontSize={2.9} fontWeight={800}>
        {pct}%
      </text>
    </g>
  );
}
