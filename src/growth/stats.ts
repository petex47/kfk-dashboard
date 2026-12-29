import type { Cook, GrowthPayload } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function parseDay(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function fmtDate(iso: string): string {
  const d = parseDay(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

export function fmtShort(iso: string): string {
  const d = parseDay(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()} '${String(d.getUTCFullYear()).slice(2)}`;
}

export function fmtMonth(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return `${MONTHS[m - 1]} ${String(y).slice(2)}`;
}

export const money = (n: number, cents = false) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  });

export const num = (n: number) => n.toLocaleString("en-US");

export type Milestone = { date: string; title: string; body: string };

export type GrowthStats = {
  cooks: Cook[];
  revenueCooks: Cook[];
  missingRevenue: Cook[];
  first: Cook;
  latest: Cook;
  allTime: number;
  notionTotal: number;
  preNotion: { revenue: number; label: string };
  last12: { total: number; count: number; from: string; to: string };
  best: Cook | null;
  avg: { year: number; avg: number; count: number; prevYear: number; prevAvg: number; prevCount: number; change: number | null };
  meals: { sold: number; made: number; withCounts: number };
  record: Cook | null;
  monthly: { key: string; revenue: number; cooks: number }[];
  cumulative: { date: string; total: number }[];
  milestones: Milestone[];
};

export function computeStats(data: GrowthPayload): GrowthStats | null {
  const cooks = data.cooks;
  if (cooks.length === 0) return null;

  const revenueCooks = cooks.filter((c) => c.revenue != null);
  const missingRevenue = cooks.filter((c) => c.revenue == null);
  const first = cooks[0];
  const latest = cooks[cooks.length - 1];
  const notionTotal = revenueCooks.reduce((s, c) => s + (c.revenue ?? 0), 0);
  const pre = data.preNotion.revenue || 0;

  // Last 12 months: cooks within 365 days of the latest cook.
  const cutoff = parseDay(latest.date).getTime() - 364 * 86400000;
  const recent = revenueCooks.filter((c) => parseDay(c.date).getTime() >= cutoff);
  const last12 = {
    total: recent.reduce((s, c) => s + (c.revenue ?? 0), 0),
    count: recent.length,
    from: recent[0]?.date ?? latest.date,
    to: recent[recent.length - 1]?.date ?? latest.date,
  };

  const best = revenueCooks.reduce<Cook | null>(
    (b, c) => (b == null || (c.revenue ?? 0) > (b.revenue ?? 0) ? c : b),
    null,
  );

  const year = parseDay(latest.date).getUTCFullYear();
  const inYear = (y: number) => revenueCooks.filter((c) => parseDay(c.date).getUTCFullYear() === y);
  const cur = inYear(year);
  const prev = inYear(year - 1);
  const avgOf = (list: Cook[]) =>
    list.length ? list.reduce((s, c) => s + (c.revenue ?? 0), 0) / list.length : 0;
  const curAvg = avgOf(cur);
  const prevAvg = avgOf(prev);

  const withCounts = cooks.filter((c) => c.mealsSold != null && c.mealsMade != null);
  const meals = {
    sold: cooks.reduce((s, c) => s + (c.mealsSold ?? 0), 0),
    made: cooks.reduce((s, c) => s + (c.mealsMade ?? 0), 0),
    withCounts: withCounts.length,
  };

  const record = cooks.reduce<Cook | null>(
    (b, c) => (c.mealsMade != null && (b == null || c.mealsMade > (b.mealsMade ?? 0)) ? c : b),
    null,
  );

  const monthMap = new Map<string, { revenue: number; cooks: number }>();
  for (const c of revenueCooks) {
    const key = c.date.slice(0, 7);
    const m = monthMap.get(key) ?? { revenue: 0, cooks: 0 };
    m.revenue += c.revenue ?? 0;
    m.cooks += 1;
    monthMap.set(key, m);
  }
  const monthly = [...monthMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => ({ key, ...v }));

  let running = pre;
  const cumulative = revenueCooks.map((c) => {
    running += c.revenue ?? 0;
    return { date: c.date, total: running };
  });

  const milestones: Milestone[] = [
    {
      date: first.date,
      title: "Notion tracking starts",
      body: "Weekly production pages track revenue, orders and meals for every cook.",
    },
  ];
  const hit100 = cumulative.find((p) => p.total >= 100000);
  if (hit100) {
    milestones.push({
      date: hit100.date,
      title: "$100K all-time",
      body: `The ${fmtShort(hit100.date)} cook pushes the running total to ${money(hit100.total)}.`,
    });
  }
  if (record) {
    milestones.push({
      date: record.date,
      title: `${record.mealsMade}-meal record`,
      body: `Most meals ever made in one cook${record.mealsSold != null ? ` (${num(record.mealsSold)} sold)` : ""}.`,
    });
  }
  if (best && best.date !== record?.date) {
    milestones.push({
      date: best.date,
      title: "Best revenue week",
      body: `${money(best.revenue ?? 0)} from ${best.orders ?? "?"} orders.`,
    });
  } else if (best && record && best.date === record.date) {
    milestones[milestones.length - 1].body += ` Also the best revenue week (${money(best.revenue ?? 0)}).`;
  }
  milestones.push({
    date: latest.date,
    title: "Latest cook",
    body:
      latest.revenue != null
        ? `${money(latest.revenue)} · ${latest.orders ?? "?"} orders · ${latest.mealsSold ?? "?"} meals sold.`
        : `${latest.orders ?? "?"} orders · ${latest.mealsSold ?? "?"} meals sold. Revenue not filled in yet.`,
  });

  return {
    cooks,
    revenueCooks,
    missingRevenue,
    first,
    latest,
    allTime: notionTotal + pre,
    notionTotal,
    preNotion: { revenue: pre, label: data.preNotion.label },
    last12,
    best,
    avg: {
      year,
      avg: curAvg,
      count: cur.length,
      prevYear: year - 1,
      prevAvg,
      prevCount: prev.length,
      change: prevAvg > 0 ? (curAvg - prevAvg) / prevAvg : null,
    },
    meals,
    record,
    monthly,
    cumulative,
    milestones: milestones.slice(0, 5),
  };
}
