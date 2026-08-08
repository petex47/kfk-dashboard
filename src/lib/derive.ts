import type { DerivedMetrics, WeekEntry } from "../types";

export function deriveRow(w: WeekEntry): DerivedMetrics {
  const totalCust = (w.newcust || 0) + (w.repeatcust || 0);
  const aov = totalCust > 0 ? w.revenue / totalCust : 0;
  const foodCostPct = w.revenue > 0 ? (w.foodcost / w.revenue) * 100 : 0;
  const margin = (w.revenue || 0) - (w.foodcost || 0);
  const marginPct = w.revenue > 0 ? (margin / w.revenue) * 100 : 0;
  const conversion = w.leads > 0 ? (w.newcust / w.leads) * 100 : 0;
  const cac = w.newcust > 0 && w.marketing > 0 ? w.marketing / w.newcust : 0;
  const repeatPct = totalCust > 0 ? (w.repeatcust / totalCust) * 100 : 0;
  return { totalCust, aov, foodCostPct, margin, marginPct, conversion, cac, repeatPct };
}

export function money(n: number): string {
  return (
    "$" +
    Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })
  );
}

export function pct(n: number): string {
  return (Number.isFinite(n) ? n.toFixed(1) : "0.0") + "%";
}

export function monthlyRunRate(weeklyRevenue: number): number {
  return weeklyRevenue * 4.33;
}

/** Signed week-over-week delta. `null` if prior week missing. */
export function delta(current: number, prior: number | undefined): number | null {
  if (prior === undefined) return null;
  return current - prior;
}

export function formatDelta(
  d: number | null,
  opts: { money?: boolean; pctPts?: boolean; invertGood?: boolean } = {},
): { text: string; dir: "up" | "down" | "flat" | "none"; good: boolean | null } {
  if (d === null) return { text: "—", dir: "none", good: null };
  if (d === 0) return { text: "flat vs last wk", dir: "flat", good: null };

  const dir = d > 0 ? "up" : "down";
  const abs = Math.abs(d);
  let text: string;
  if (opts.money) text = `${d > 0 ? "+" : "−"}${money(abs)}`;
  else if (opts.pctPts) text = `${d > 0 ? "+" : "−"}${abs.toFixed(1)} pts`;
  else text = `${d > 0 ? "+" : "−"}${Number.isInteger(abs) ? abs : abs.toFixed(1)}`;

  // Higher is good unless invertGood (e.g. food cost %, hours)
  let good: boolean | null = null;
  if (opts.invertGood) good = d < 0;
  else good = d > 0;

  return { text: `${text} vs last wk`, dir, good };
}

export function emailGrowth(
  current: number,
  prior: number | undefined,
): number | null {
  return delta(current, prior);
}
