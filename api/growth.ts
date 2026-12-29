import type { IncomingMessage, ServerResponse } from "node:http";
import { Client } from "@notionhq/client";
import type {
  DatabaseObjectResponse,
  PageObjectResponse,
} from "@notionhq/client";

/**
 * GET /api/growth
 *
 * Reads every cook page in the KFK Production ARCHIVE (Notion) and returns one
 * row per cook. Runs as a Vercel serverless function in production and through
 * the Vite dev plugin locally, so NOTION_TOKEN never reaches the browser.
 *
 * Env:
 *   NOTION_TOKEN             required  Notion integration secret
 *   NOTION_DATA_SOURCE_ID    optional  data source (collection) id of the archive
 *   NOTION_DATABASE_ID       optional  used to look up the data source if the above is unset
 *   KFK_PRE_NOTION_REVENUE   optional  revenue earned outside Notion (pre-Aug 2025 payments,
 *                                      events, cooks never logged). Added to all-time totals.
 *   KFK_PRE_NOTION_LABEL     optional  short label for that amount
 *   KFK_EXCLUDE              optional  regex of page names to skip (default: "\(old\)|CLOSED|TEMPLATE")
 *   KFK_GOALS                optional  JSON of goal targets, kept out of this public repo, e.g.
 *     {"monthly":10000,"monthlyStretch":15000,"weekly":2500,"mealsFloor":250,
 *      "mealsStretch":400,"marginFloor":30,"marginStretch":40}   (example values)
 */

export type Cook = {
  date: string; // YYYY-MM-DD from the Due column
  name: string;
  revenue: number | null;
  orders: number | null;
  mealsSold: number | null;
  mealsMade: number | null;
  cogs: number | null; // COGS ($), food cost
  labor: number | null; // Labor Cost ($)
};

export type Goals = {
  monthly?: number;
  monthlyStretch?: number;
  weekly?: number;
  mealsFloor?: number;
  mealsStretch?: number;
  marginFloor?: number; // percent
  marginStretch?: number; // percent
};

export type GrowthPayload = {
  source: "notion";
  fetchedAt: string;
  cooks: Cook[];
  excluded: string[];
  preNotion: { revenue: number; label: string };
  goals: Goals | null;
};

const DEFAULT_EXCLUDE = "\\(old\\)|CLOSED|TEMPLATE";

type Prop = PageObjectResponse["properties"][string];

function readNumber(prop: Prop | undefined): number | null {
  if (!prop) return null;
  if (prop.type === "number") return prop.number;
  if (prop.type === "formula" && prop.formula.type === "number") {
    return prop.formula.number;
  }
  return null;
}

function readText(prop: Prop | undefined): string {
  if (!prop) return "";
  if (prop.type === "title") return prop.title.map((t) => t.plain_text).join("").trim();
  if (prop.type === "rich_text") {
    return prop.rich_text.map((t) => t.plain_text).join("").trim();
  }
  return "";
}

function readDate(prop: Prop | undefined): string | null {
  if (!prop) return null;
  if (prop.type === "date") return prop.date?.start?.slice(0, 10) ?? null;
  if (prop.type === "formula" && prop.formula.type === "date") {
    return prop.formula.date?.start?.slice(0, 10) ?? null;
  }
  return null;
}

/** Find a property by name, ignoring case and spacing. */
function pick(page: PageObjectResponse, ...names: string[]): Prop | undefined {
  const wanted = names.map((n) => n.toLowerCase().replace(/\s+/g, " ").trim());
  for (const [name, prop] of Object.entries(page.properties)) {
    const n = name.toLowerCase().replace(/\s+/g, " ").trim();
    if (wanted.includes(n)) return prop;
  }
  return undefined;
}

export function pageToCook(page: PageObjectResponse): Cook | null {
  const date = readDate(pick(page, "Due", "Cook Date", "Date"));
  if (!date) return null;
  const titleProp = Object.values(page.properties).find((p) => p.type === "title");
  return {
    date,
    name: readText(titleProp),
    revenue: readNumber(pick(page, "Revenue ($)", "Revenue")),
    orders: readNumber(pick(page, "Orders")),
    mealsSold: readNumber(pick(page, "Meals Sold")),
    mealsMade: readNumber(pick(page, "Meals Made")),
    cogs: readNumber(pick(page, "COGS ($)", "COGS", "Food Cost")),
    labor: readNumber(pick(page, "Labor Cost ($)", "Labor Cost")),
  };
}

function filledCount(c: Cook): number {
  return [c.revenue, c.orders, c.mealsSold, c.mealsMade].filter((v) => v != null).length;
}

/**
 * Drop template/duplicate pages and empty rows, then keep one row per cook date
 * (the one with the most numbers filled in).
 */
export function cleanCooks(
  raw: Cook[],
  excludePattern: string = DEFAULT_EXCLUDE,
): { cooks: Cook[]; excluded: string[] } {
  const exclude = new RegExp(excludePattern, "i");
  const excluded: string[] = [];
  const byDate = new Map<string, Cook>();

  for (const cook of raw) {
    if (exclude.test(cook.name)) {
      if (filledCount(cook) > 0) excluded.push(cook.name);
      continue;
    }
    if (filledCount(cook) === 0) continue;
    const existing = byDate.get(cook.date);
    if (!existing || filledCount(cook) > filledCount(existing)) {
      byDate.set(cook.date, cook);
    }
  }

  const cooks = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  return { cooks, excluded };
}

const GOAL_KEYS: (keyof Goals)[] = [
  "monthly",
  "monthlyStretch",
  "weekly",
  "mealsFloor",
  "mealsStretch",
  "marginFloor",
  "marginStretch",
];

/** Parse KFK_GOALS; keep only positive numbers for known keys. */
export function parseGoals(raw: string | undefined): Goals | null {
  if (!raw?.trim()) return null;
  try {
    const obj = JSON.parse(raw) as Record<string, unknown>;
    const goals: Goals = {};
    for (const key of GOAL_KEYS) {
      const v = Number(obj[key]);
      if (Number.isFinite(v) && v > 0) goals[key] = v;
    }
    return Object.keys(goals).length ? goals : null;
  } catch {
    return null;
  }
}

function toUuid(raw: string): string {
  const hex = raw.replace(/-/g, "");
  if (hex.length !== 32) return raw;
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

async function resolveDataSourceId(notion: Client): Promise<string> {
  const direct = process.env.NOTION_DATA_SOURCE_ID?.trim();
  if (direct) return toUuid(direct);
  const databaseId = process.env.NOTION_DATABASE_ID?.trim();
  if (!databaseId) {
    throw new Error("Set NOTION_DATA_SOURCE_ID or NOTION_DATABASE_ID.");
  }
  const db = (await notion.databases.retrieve({
    database_id: toUuid(databaseId),
  })) as DatabaseObjectResponse;
  const first = db.data_sources?.[0]?.id;
  if (!first) throw new Error("That Notion database has no data source.");
  return first;
}

export async function loadGrowthData(): Promise<GrowthPayload> {
  const token = process.env.NOTION_TOKEN?.trim();
  if (!token) throw new Error("NOTION_TOKEN is not set.");

  const notion = new Client({ auth: token });
  const dataSourceId = await resolveDataSourceId(notion);

  const raw: Cook[] = [];
  let cursor: string | undefined;
  do {
    const res = await notion.dataSources.query({
      data_source_id: dataSourceId,
      start_cursor: cursor,
      page_size: 100,
    });
    for (const result of res.results) {
      if (result.object !== "page" || !("properties" in result)) continue;
      const cook = pageToCook(result as PageObjectResponse);
      if (cook) raw.push(cook);
    }
    cursor = res.has_more ? (res.next_cursor ?? undefined) : undefined;
  } while (cursor);

  const { cooks, excluded } = cleanCooks(
    raw,
    process.env.KFK_EXCLUDE?.trim() || DEFAULT_EXCLUDE,
  );

  const pre = Number.parseFloat(process.env.KFK_PRE_NOTION_REVENUE ?? "");
  return {
    source: "notion",
    fetchedAt: new Date().toISOString(),
    cooks,
    excluded,
    preNotion: {
      revenue: Number.isFinite(pre) ? pre : 0,
      label: process.env.KFK_PRE_NOTION_LABEL?.trim() || "Revenue before Notion tracking",
    },
    goals: parseGoals(process.env.KFK_GOALS),
  };
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader("Content-Type", "application/json");
  if (req.method && req.method !== "GET") {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }
  try {
    const data = await loadGrowthData();
    // Fresh within 10 minutes of a Notion edit; serve the last copy while refreshing.
    res.setHeader("Cache-Control", "s-maxage=600, stale-while-revalidate=3600");
    res.statusCode = 200;
    res.end(JSON.stringify(data));
  } catch (err) {
    res.statusCode = 502;
    res.setHeader("Cache-Control", "no-store");
    res.end(
      JSON.stringify({ error: err instanceof Error ? err.message : "Notion request failed" }),
    );
  }
}
