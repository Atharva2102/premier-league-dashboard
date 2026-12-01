// Refit the shot xG model in lib/data/derive/xg.ts from this season's ESPN play-by-play.
//
//   node scripts/fit-xg.mjs            download every finished match, fit, print weights
//   node scripts/fit-xg.mjs cache.json reuse (or create) a local download
//
// Classification (body part, situation) mirrors parseShots in lib/data/normalize/espn.ts; keep them in step.
import fs from "node:fs";

const ESPN = "https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1";
const FPL = "https://fantasy.premierleague.com/api";
const cacheFile = process.argv[2];

async function download() {
  const fixtures = await (await fetch(`${FPL}/fixtures/`)).json();
  const days = [...new Set(fixtures.filter((f) => f.started && f.kickoff_time).map((f) => f.kickoff_time.slice(0, 10).replaceAll("-", "")))].sort();
  const matches = [];
  for (const day of days) {
    const board = await (await fetch(`${ESPN}/scoreboard?dates=${day}`)).json();
    for (const ev of board.events ?? []) {
      if (ev.status?.type?.state !== "post") continue;
      const s = await (await fetch(`${ESPN}/summary?event=${ev.id}`)).json();
      matches.push({ id: ev.id, commentary: s.commentary ?? [] });
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  return matches;
}

let matches;
if (cacheFile && fs.existsSync(cacheFile)) matches = JSON.parse(fs.readFileSync(cacheFile, "utf8"));
else {
  matches = await download();
  if (cacheFile) fs.writeFileSync(cacheFile, JSON.stringify(matches));
}

function situation(text) {
  const s = text.toLowerCase();
  if (s.includes("direct free kick")) return "free-kick";
  if (s.includes("following a corner")) return "corner";
  if (s.includes("set piece")) return "set-piece";
  if (s.includes("fast break")) return "fast-break";
  return "open-play";
}

const rows = [];
for (const m of matches)
  for (const c of m.commentary) {
    const p = c.play;
    const type = p?.type?.text ?? "";
    if (!/^(Shot|Goal)/.test(type) || p.fieldPositionX == null || p.fieldPositionY == null) continue; // no penalties or own goals
    const text = c.text ?? p.text ?? "";
    const dx = ((100 - p.fieldPositionX) / 100) * 105;
    const dy = ((p.fieldPositionY - 50) / 100) * 68;
    const dist = Math.hypot(dx, dy);
    let angle = Math.atan2(7.32 * dx, dx * dx + dy * dy - 3.66 ** 2);
    if (angle < 0) angle += Math.PI;
    const sit = situation(text);
    rows.push({
      y: type.startsWith("Goal") ? 1 : 0,
      match: m.id,
      f: [1, angle, dist, Math.log(dist + 1), /header/i.test(text) ? 1 : 0, sit === "corner" ? 1 : 0, sit === "set-piece" ? 1 : 0, sit === "free-kick" ? 1 : 0, sit === "fast-break" ? 1 : 0],
    });
  }

const NAMES = ["intercept", "angle", "dist", "logdist", "header", "corner", "setpiece", "directfk", "fastbreak"];
const sigmoid = (z) => 1 / (1 + Math.exp(-z));
const predict = (w, r) => sigmoid(r.f.reduce((a, x, i) => a + x * w[i], 0));

/** L2-regularised logistic regression by Newton-Raphson (intercept unpenalised). */
function fit(data, lambda = 1) {
  const k = NAMES.length;
  let w = new Array(k).fill(0);
  for (let it = 0; it < 50; it++) {
    const g = new Array(k).fill(0);
    const H = Array.from({ length: k }, () => new Array(k).fill(0));
    for (const r of data) {
      const p = predict(w, r);
      for (let i = 0; i < k; i++) {
        g[i] += (p - r.y) * r.f[i];
        for (let j = 0; j < k; j++) H[i][j] += p * (1 - p) * r.f[i] * r.f[j];
      }
    }
    for (let i = 1; i < k; i++) {
      g[i] += lambda * w[i];
      H[i][i] += lambda;
    }
    const A = H.map((row, i) => [...row, g[i]]);
    for (let i = 0; i < k; i++) {
      let pivot = i;
      for (let r = i + 1; r < k; r++) if (Math.abs(A[r][i]) > Math.abs(A[pivot][i])) pivot = r;
      [A[i], A[pivot]] = [A[pivot], A[i]];
      for (let r = 0; r < k; r++)
        if (r !== i) {
          const f = A[r][i] / A[i][i];
          for (let c = i; c <= k; c++) A[r][c] -= f * A[i][c];
        }
    }
    const step = A.map((row, i) => row[k] / row[i]);
    w = w.map((x, i) => x - step[i]);
    if (Math.max(...step.map(Math.abs)) < 1e-9) break;
  }
  return w;
}

// 5-fold cross-validation grouped by match
const ids = [...new Set(rows.map((r) => r.match))];
const fold = Object.fromEntries(ids.map((id, i) => [id, i % 5]));
const oof = new Array(rows.length);
for (let k = 0; k < 5; k++) {
  const w = fit(rows.filter((r) => fold[r.match] !== k));
  rows.forEach((r, i) => {
    if (fold[r.match] === k) oof[i] = predict(w, r);
  });
}
const ys = rows.map((r) => r.y);
const goals = ys.reduce((a, b) => a + b, 0);
const logLoss = (ps) => -ys.reduce((a, y, i) => a + (y ? Math.log(ps[i]) : Math.log(1 - ps[i])), 0) / ys.length;
const pos = oof.filter((_, i) => ys[i]);
const neg = oof.filter((_, i) => !ys[i]);
let auc = 0;
for (const p of pos) for (const n of neg) auc += p > n ? 1 : p === n ? 0.5 : 0;

console.log(`${matches.length} matches, ${rows.length} non-penalty shots, ${goals} goals`);
console.log(`CV log loss ${logLoss(oof).toFixed(4)} (constant-rate baseline ${logLoss(ys.map(() => goals / ys.length)).toFixed(4)}), CV AUC ${(auc / pos.length / neg.length).toFixed(3)}`);
for (const [a, b] of [[0, 0.03], [0.03, 0.06], [0.06, 0.1], [0.1, 0.2], [0.2, 0.4], [0.4, 1]]) {
  const band = oof.map((p, i) => [p, ys[i]]).filter(([p]) => p >= a && p < b);
  const mean = (j) => band.reduce((s, r) => s + r[j], 0) / band.length;
  console.log(`  ${a.toFixed(2)}-${b.toFixed(2)}  n=${String(band.length).padStart(4)}  predicted ${mean(0).toFixed(3)}  observed ${mean(1).toFixed(3)}`);
}
const w = fit(rows);
console.log("\nconst WEIGHTS = {");
NAMES.forEach((n, i) => console.log(`  ${n}: ${+w[i].toFixed(4)},`));
console.log("} as const;");
