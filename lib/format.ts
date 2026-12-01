const UK_TZ = "Europe/London";

export function fmtDate(
  iso: string | null | undefined,
  opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" },
) {
  if (!iso) return "TBC";
  return new Intl.DateTimeFormat("en-GB", { timeZone: UK_TZ, ...opts }).format(new Date(iso));
}

export function fmtDateLong(iso: string | null | undefined) {
  return fmtDate(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export function fmtTime(iso: string | null | undefined) {
  if (!iso) return "TBC";
  return new Intl.DateTimeFormat("en-GB", { timeZone: UK_TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function fmtDateTime(iso: string | null | undefined) {
  if (!iso) return "TBC";
  return `${fmtDate(iso)} · ${fmtTime(iso)} UK`;
}

export function fmtNumber(n: number | null | undefined, decimals = 0) {
  if (n === null || n === undefined || !Number.isFinite(n)) return "–";
  return new Intl.NumberFormat("en-GB", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n);
}

export function fmtSigned(n: number | null | undefined, decimals = 0) {
  if (n === null || n === undefined || !Number.isFinite(n)) return "–";
  const s = fmtNumber(Math.abs(n), decimals);
  return n > 0 ? `+${s}` : n < 0 ? `−${s}` : s;
}

export function fmtPct(n: number | null | undefined, decimals = 0) {
  if (n === null || n === undefined || !Number.isFinite(n)) return "–";
  return `${fmtNumber(n, decimals)}%`;
}

export function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function playerDisplayName(p: { knownName: string | null; firstName: string; secondName: string; webName: string }) {
  if (p.knownName) return p.knownName;
  const full = `${p.firstName} ${p.secondName}`.trim();
  return full || p.webName;
}

export function ageFrom(birthDate: string | null | undefined) {
  if (!birthDate) return null;
  const b = new Date(birthDate);
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age;
}

export function gradeFor(value: number, scale: [number, number, number, number, number]): "A" | "B" | "C" | "D" | "E" | "F" {
  const [a, b, c, d, e] = scale;
  if (value >= a) return "A";
  if (value >= b) return "B";
  if (value >= c) return "C";
  if (value >= d) return "D";
  if (value >= e) return "E";
  return "F";
}
