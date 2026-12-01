import type { Shot } from "@/lib/data/types";

/** Pitch in metres; home attacks the right-hand goal, away the left. */
export const PITCH_L = 105;
export const PITCH_W = 68;

/** Shot location and the point on the goal line it was heading for, in pitch metres. */
export function placeShot(s: Shot): { cx: number; cy: number; gx: number; gy: number | null } {
  // Opta y = 0 is the attacker's right touchline: bottom of the screen when attacking right, top when attacking left.
  const gy = s.goalY === null ? null : Math.min(PITCH_W, Math.max(0, s.side === "home" ? ((100 - s.goalY) / 100) * PITCH_W : (s.goalY / 100) * PITCH_W));
  if (s.side === "home") return { cx: (s.x / 100) * PITCH_L, cy: ((100 - s.y) / 100) * PITCH_W, gx: PITCH_L, gy };
  return { cx: ((100 - s.x) / 100) * PITCH_L, cy: (s.y / 100) * PITCH_W, gx: 0, gy };
}

/** Full pitch with standard markings: ESPN's green, deepened in dark mode so it sits on the dark cards. */
export function PitchMarkings() {
  const L = PITCH_L;
  const W = PITCH_W;
  const line = { fill: "none", stroke: "#ffffff", strokeOpacity: 0.55, strokeWidth: 0.3 } as const;
  const boxY = (W - 40.32) / 2;
  const sixY = (W - 18.32) / 2;
  const goalY = (W - 7.32) / 2;
  const arcDx = 16.5 - 11;
  const arcDy = Math.sqrt(9.15 ** 2 - arcDx ** 2);
  return (
    <g aria-hidden>
      <rect x={0} y={0} width={L} height={W} style={{ fill: "light-dark(#4f9a5c, #1d5a34)" }} />
      {Array.from({ length: 10 }, (_, i) => (i % 2 ? <rect key={i} x={(i * L) / 10} y={0} width={L / 10} height={W} fill="#ffffff" fillOpacity={0.045} /> : null))}
      <rect x={0} y={0} width={L} height={W} {...line} />
      <line x1={L / 2} y1={0} x2={L / 2} y2={W} {...line} />
      <circle cx={L / 2} cy={W / 2} r={9.15} {...line} />
      <circle cx={L / 2} cy={W / 2} r={0.35} fill="#fff" fillOpacity={0.6} />
      {[0, 1].map((end) => {
        const flip = (x: number) => (end ? L - x : x);
        return (
          <g key={end}>
            <rect x={end ? L - 16.5 : 0} y={boxY} width={16.5} height={40.32} {...line} />
            <rect x={end ? L - 5.5 : 0} y={sixY} width={5.5} height={18.32} {...line} />
            <rect x={end ? L : -1.6} y={goalY} width={1.6} height={7.32} {...line} strokeOpacity={0.8} />
            <circle cx={flip(11)} cy={W / 2} r={0.35} fill="#fff" fillOpacity={0.6} />
            <path d={`M ${flip(16.5)} ${W / 2 - arcDy} A 9.15 9.15 0 0 ${end ? 0 : 1} ${flip(16.5)} ${W / 2 + arcDy}`} {...line} />
          </g>
        );
      })}
    </g>
  );
}

// Goal mouth, seen from the shooter. Opta goal coordinates: posts at y ≈ 44.62 / 55.38 (7.32 m apart), crossbar at
// z ≈ 38 (2.44 m). Drawn in metres from the centre of the goal line.
export const GOAL_HALF = 3.66;
export const GOAL_H = 2.44;
export const MOUTH_VIEW = { x0: -6.2, x1: 6.2, z1: 4.1 };

/** Screen position (metres) of where a shot reached the goal line; y flips so the attacker's left is on the left. */
export function placeInGoal(s: Shot): { x: number; z: number } | null {
  if (s.goalY === null || s.goalZ === null) return null;
  return { x: ((50 - s.goalY) / 100) * 68, z: (s.goalZ / 38) * GOAL_H };
}

export const inMouthView = (p: { x: number; z: number }) => p.x >= MOUTH_VIEW.x0 + 0.2 && p.x <= MOUTH_VIEW.x1 - 0.2 && p.z <= MOUTH_VIEW.z1 - 0.2;

/** Goal frame with a net; children are drawn in metres with z up (use `mouthY` to convert height). */
export function GoalMouth({ children }: { children?: React.ReactNode }) {
  const { x0, x1, z1 } = MOUTH_VIEW;
  const y = (z: number) => z1 - z;
  const net: React.ReactNode[] = [];
  for (let x = -GOAL_HALF + 0.3; x < GOAL_HALF; x += 0.3) net.push(<line key={`v${x}`} x1={x} y1={y(GOAL_H)} x2={x} y2={y(0)} />);
  for (let z = 0.3; z < GOAL_H; z += 0.3) net.push(<line key={`h${z}`} x1={-GOAL_HALF} y1={y(z)} x2={GOAL_HALF} y2={y(z)} />);
  return (
    <>
      <rect x={x0} y={0} width={x1 - x0} height={z1} style={{ fill: "light-dark(#f4f6f4, #10161a)" }} />
      <g style={{ stroke: "light-dark(#c9d1cc, #2b3a40)" }} strokeWidth={0.025}>
        {net}
      </g>
      <line x1={x0} y1={y(0)} x2={x1} y2={y(0)} style={{ stroke: "light-dark(#9aa59f, #3d4b52)" }} strokeWidth={0.05} />
      <path d={`M ${-GOAL_HALF} ${y(0)} V ${y(GOAL_H)} H ${GOAL_HALF} V ${y(0)}`} fill="none" style={{ stroke: "light-dark(#1f2429, #e9eef0)" }} strokeWidth={0.12} strokeLinejoin="round" />
      {children}
    </>
  );
}

export const mouthY = (z: number) => MOUTH_VIEW.z1 - z;
