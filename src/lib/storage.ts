import type { WeekEntry } from "../types";

/** Same key as the Claude HTML artifact so existing logs migrate automatically. */
export const STORE_KEY = "kfk_dashboard_weeks_v1";

function isWeekEntry(v: unknown): v is WeekEntry {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return typeof o.date === "string";
}

function normalize(raw: unknown): WeekEntry {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  return {
    date: String(o.date ?? ""),
    revenue: Number(o.revenue) || 0,
    meals: Number(o.meals) || 0,
    newcust: Number(o.newcust) || 0,
    repeatcust: Number(o.repeatcust) || 0,
    leads: Number(o.leads) || 0,
    foodcost: Number(o.foodcost) || 0,
    marketing: Number(o.marketing) || 0,
    cash: Number(o.cash) || 0,
    email: Number(o.email) || 0,
    b2b: Number(o.b2b) || 0,
    hours: Number(o.hours) || 0,
    training: Number(o.training) || 0,
    substack: Boolean(o.substack),
    youtube: Boolean(o.youtube),
    note: String(o.note ?? ""),
  };
}

export function loadWeeks(): WeekEntry[] {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isWeekEntry)
      .map(normalize)
      .sort((a, b) => a.date.localeCompare(b.date));
  } catch {
    return [];
  }
}

export function saveWeeks(weeks: WeekEntry[]): void {
  localStorage.setItem(STORE_KEY, JSON.stringify(weeks));
}

export function upsertWeek(weeks: WeekEntry[], row: WeekEntry): WeekEntry[] {
  const next = [...weeks];
  const idx = next.findIndex((w) => w.date === row.date);
  if (idx >= 0) next[idx] = row;
  else next.push(row);
  next.sort((a, b) => a.date.localeCompare(b.date));
  return next;
}

export function deleteWeek(weeks: WeekEntry[], date: string): WeekEntry[] {
  return weeks.filter((w) => w.date !== date);
}
