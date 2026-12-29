import type { Cook, Goals } from "./types";
import { fmtShort, money, num } from "./stats";

export type GoalRow = {
  title: string;
  value: string; // headline progress, e.g. "44%" or "$2,189"
  detail: string;
  fraction: number; // 0..1 fill of the bar
  marker?: number; // 0..1 position of a floor marker on the bar
  hit: boolean;
};

const WEEKS_PER_MONTH = 52 / 12;

/** YYYY-MM for "now" in San Antonio time, so the month flips at local midnight. */
export function currentMonthKey(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const y = parts.find((p) => p.type === "year")?.value;
  const m = parts.find((p) => p.type === "month")?.value;
  return `${y}-${m}`;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const clamp = (n: number) => Math.min(Math.max(n, 0), 1);

function range(list: Cook[]): string {
  if (list.length === 0) return "";
  const a = fmtShort(list[0].date);
  const b = fmtShort(list[list.length - 1].date);
  return a === b ? a : `${a} – ${b}`;
}

/**
 * Turn goal targets (from KFK_GOALS) into progress rows, all computed from
 * the Notion cooks. Any goal without a target is skipped.
 */
export function computeGoals(cooks: Cook[], goals: Goals, now: Date = new Date()): GoalRow[] {
  const rows: GoalRow[] = [];
  const revenueCooks = cooks.filter((c) => c.revenue != null);
  const last4Rev = revenueCooks.slice(-4);
  const avg4 = last4Rev.length
    ? last4Rev.reduce((s, c) => s + (c.revenue ?? 0), 0) / last4Rev.length
    : 0;

  const monthKey = currentMonthKey(now);
  const monthName = MONTH_NAMES[Number(monthKey.slice(5)) - 1];
  const inMonth = cooks.filter((c) => c.date.startsWith(monthKey));
  const monthRevenue = inMonth.reduce((s, c) => s + (c.revenue ?? 0), 0);
  const monthMissing = inMonth.filter((c) => c.revenue == null).length;
  const runRate = avg4 * WEEKS_PER_MONTH;

  const monthDetail = () => {
    let d = `${money(monthRevenue)} so far in ${monthName} (${inMonth.length} cook${inMonth.length === 1 ? "" : "s"}`;
    if (monthMissing) d += `, ${monthMissing} without revenue in Notion`;
    d += `). Your last-4-cook pace is about ${money(runRate)} a month.`;
    return d;
  };

  if (goals.monthly) {
    rows.push({
      title: `${money(goals.monthly)} a month floor`,
      value: `${Math.round((monthRevenue / goals.monthly) * 100)}%`,
      detail: monthDetail(),
      fraction: clamp(monthRevenue / goals.monthly),
      hit: monthRevenue >= goals.monthly,
    });
  }

  if (goals.monthlyStretch) {
    const marginText =
      goals.marginFloor && goals.marginStretch
        ? ` at ${goals.marginFloor}–${goals.marginStretch}% margin`
        : "";
    rows.push({
      title: `${money(goals.monthlyStretch)} a month${marginText}`,
      value: `${Math.round((monthRevenue / goals.monthlyStretch) * 100)}%`,
      detail: `Takes about ${money(goals.monthlyStretch / WEEKS_PER_MONTH)} a week. ${money(monthRevenue)} so far in ${monthName}.`,
      fraction: clamp(monthRevenue / goals.monthlyStretch),
      hit: monthRevenue >= goals.monthlyStretch,
    });
  }

  if (goals.weekly) {
    rows.push({
      title: `${money(goals.weekly)} a week`,
      value: money(avg4),
      detail: last4Rev.length
        ? `Average of your last ${last4Rev.length} cooks with revenue (${range(last4Rev)}). ${Math.round((avg4 / goals.weekly) * 100)}% of the goal.`
        : "No cooks with revenue yet.",
      fraction: clamp(avg4 / goals.weekly),
      hit: avg4 >= goals.weekly,
    });
  }

  if (goals.mealsFloor || goals.mealsStretch) {
    const mealCooks = cooks.filter((c) => c.mealsSold != null).slice(-4);
    const avgMeals = mealCooks.length
      ? mealCooks.reduce((s, c) => s + (c.mealsSold ?? 0), 0) / mealCooks.length
      : 0;
    const best = cooks.reduce((m, c) => Math.max(m, c.mealsSold ?? 0), 0);
    const top = goals.mealsStretch ?? goals.mealsFloor ?? 1;
    const title =
      goals.mealsFloor && goals.mealsStretch
        ? `${num(goals.mealsFloor)} meals floor, ${num(goals.mealsStretch)} stretch`
        : `${num(top)} meals a week`;
    rows.push({
      title,
      value: num(Math.round(avgMeals)),
      detail: `Meals sold, average of your last ${mealCooks.length} cooks (${range(mealCooks)}). Best ever: ${num(best)}.`,
      fraction: clamp(avgMeals / top),
      marker: goals.mealsFloor && goals.mealsStretch ? goals.mealsFloor / goals.mealsStretch : undefined,
      hit: avgMeals >= (goals.mealsFloor ?? top),
    });
  }

  if (goals.marginFloor || goals.marginStretch) {
    const costed = cooks
      .filter((c) => c.revenue != null && c.revenue > 0 && c.cogs != null && c.labor != null)
      .slice(-4);
    const rev = costed.reduce((s, c) => s + (c.revenue ?? 0), 0);
    const cost = costed.reduce((s, c) => s + (c.cogs ?? 0) + (c.labor ?? 0), 0);
    const margin = rev > 0 ? ((rev - cost) / rev) * 100 : 0;
    const top = goals.marginStretch ?? goals.marginFloor ?? 1;
    const title =
      goals.marginFloor && goals.marginStretch
        ? `${goals.marginFloor}% margin floor, ${goals.marginStretch}% stretch`
        : `${top}% margin`;
    rows.push({
      title,
      value: costed.length ? `${margin.toFixed(1)}%` : "—",
      detail: costed.length
        ? `Last ${costed.length} cooks with food cost and labor logged (${range(costed)}). Counts food and labor only.`
        : "No cooks have both COGS ($) and Labor Cost ($) filled in yet.",
      fraction: clamp(margin / top),
      marker: goals.marginFloor && goals.marginStretch ? goals.marginFloor / goals.marginStretch : undefined,
      hit: costed.length > 0 && margin >= (goals.marginFloor ?? top),
    });
  }

  return rows;
}
