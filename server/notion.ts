import { Client } from "@notionhq/client";
import type {
  DataSourceObjectResponse,
  DatabaseObjectResponse,
  PageObjectResponse,
  PartialPageObjectResponse,
} from "@notionhq/client";

/** Dashboard week row shape (kept local so the server does not import React src). */
export type WeekEntry = {
  date: string;
  revenue: number;
  meals: number;
  newcust: number;
  repeatcust: number;
  leads: number;
  foodcost: number;
  marketing: number;
  cash: number;
  email: number;
  b2b: number;
  hours: number;
  training: number;
  substack: boolean;
  youtube: boolean;
  note: string;
};

type WeekField = keyof WeekEntry;

/**
 * Exact normalized property names only (no fuzzy includes).
 * Tuned for KFK Production ARCHIVE + common dashboard labels.
 */
const FIELD_ALIASES: Record<WeekField, string[]> = {
  date: ["due", "week ending", "week end", "date", "week of"],
  revenue: ["revenue", "revenue ($)", "sales", "gross revenue"],
  meals: ["meals sold", "meals", "meal count"],
  newcust: [
    "new clients/wk",
    "new clients wk",
    "new customers",
    "new cust",
    "newcust",
    "new customer",
  ],
  repeatcust: ["repeat customers", "repeat cust", "repeatcust", "returning"],
  leads: ["referrals", "leads", "inquiries", "leads / inquiries"],
  foodcost: ["cogs ($)", "cogs", "food cost", "foodcost"],
  marketing: ["marketing", "sample spend", "marketing / sample spend", "ads"],
  cash: ["cash", "cash in bank", "bank", "cash balance"],
  email: ["email", "email list", "tribe", "list total", "email / tribe list total"],
  b2b: ["b2b", "b2b gym", "b2b gym accounts", "gym accounts"],
  hours: [
    "labor hours",
    "hours",
    "hours worked",
    "hours worked (kfk)",
    "kfk hours",
  ],
  training: ["training", "training days"],
  substack: ["substack"],
  youtube: ["youtube", "yt"],
  note: ["note", "focus", "founder focus", "notes", "week focus", "name"],
};

function norm(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[$%]/g, "")
    .replace(/[_/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function resolveField(propName: string): WeekField | null {
  const n = norm(propName);
  for (const [field, aliases] of Object.entries(FIELD_ALIASES) as [
    WeekField,
    string[],
  ][]) {
    if (aliases.some((a) => norm(a) === n)) return field;
  }
  return null;
}

type NotionProp = PageObjectResponse["properties"][string];

/** Prefer real number/date columns over formulas when both map to the same field. */
function propPriority(prop: NotionProp): number {
  switch (prop.type) {
    case "date":
      return 3;
    case "number":
    case "checkbox":
      return 2;
    case "title":
    case "rich_text":
      return 1;
    case "formula":
      return 0;
    default:
      return 0;
  }
}

function readProp(prop: NotionProp): string | number | boolean | null {
  switch (prop.type) {
    case "title":
      return prop.title.map((t) => t.plain_text).join("").trim() || null;
    case "rich_text":
      return prop.rich_text.map((t) => t.plain_text).join("").trim() || null;
    case "number":
      return prop.number;
    case "checkbox":
      return prop.checkbox;
    case "date":
      return prop.date?.start ?? null;
    case "select":
      return prop.select?.name ?? null;
    case "status":
      return prop.status?.name ?? null;
    case "formula": {
      const f = prop.formula;
      if (f.type === "number") return f.number;
      if (f.type === "string") return f.string;
      if (f.type === "boolean") return f.boolean;
      if (f.type === "date") return f.date?.start ?? null;
      return null;
    }
    default:
      return null;
  }
}

function toDateISO(value: string | number | boolean | null): string | null {
  if (value == null || value === false) return null;
  const s = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function toNumber(value: string | number | boolean | null): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value == null) return 0;
  const n = parseFloat(String(value).replace(/[$,]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function toBool(value: string | number | boolean | null): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (value == null) return false;
  const s = String(value).trim().toLowerCase();
  return s === "true" || s === "yes" || s === "1" || s === "done";
}

function emptyWeek(date: string): WeekEntry {
  return {
    date,
    revenue: 0,
    meals: 0,
    newcust: 0,
    repeatcust: 0,
    leads: 0,
    foodcost: 0,
    marketing: 0,
    cash: 0,
    email: 0,
    b2b: 0,
    hours: 0,
    training: 0,
    substack: false,
    youtube: false,
    note: "",
  };
}

function isFullPage(
  page: PageObjectResponse | PartialPageObjectResponse,
): page is PageObjectResponse {
  return "properties" in page && page.object === "page";
}

export function pageToWeek(page: PageObjectResponse): WeekEntry | null {
  const mapped: Partial<Record<WeekField, string | number | boolean | null>> =
    {};
  const priority: Partial<Record<WeekField, number>> = {};

  for (const [name, prop] of Object.entries(page.properties)) {
    const field = resolveField(name);
    if (!field) continue;
    // Don't treat the Name title as the week date — KFK uses Due.
    if (field === "note" && prop.type === "title") {
      // allow note from Name below
    }
    const prio = propPriority(prop);
    if ((priority[field] ?? -1) > prio) continue;
    priority[field] = prio;
    mapped[field] = readProp(prop);
  }

  // Date must come from a real date column (Due), not the row title.
  const date = toDateISO(mapped.date ?? null);
  if (!date) return null;

  const week = emptyWeek(date);
  week.revenue = toNumber(mapped.revenue ?? null);
  week.meals = toNumber(mapped.meals ?? null);
  week.newcust = toNumber(mapped.newcust ?? null);
  week.repeatcust = toNumber(mapped.repeatcust ?? null);
  week.leads = toNumber(mapped.leads ?? null);
  week.foodcost = toNumber(mapped.foodcost ?? null);
  week.marketing = toNumber(mapped.marketing ?? null);
  week.cash = toNumber(mapped.cash ?? null);
  week.email = toNumber(mapped.email ?? null);
  week.b2b = toNumber(mapped.b2b ?? null);
  week.hours = toNumber(mapped.hours ?? null);
  week.training = Math.min(6, Math.max(0, toNumber(mapped.training ?? null)));
  week.substack = toBool(mapped.substack ?? null);
  week.youtube = toBool(mapped.youtube ?? null);
  week.note = mapped.note != null ? String(mapped.note) : "";
  return week;
}

function uuidFromNotionId(raw: string): string {
  const hex = raw.replace(/-/g, "");
  if (hex.length !== 32) return raw;
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function getNotionConfig() {
  const token = process.env.NOTION_TOKEN?.trim();
  const databaseId = process.env.NOTION_DATABASE_ID?.trim();
  const dataSourceId = process.env.NOTION_DATA_SOURCE_ID?.trim();
  return {
    token,
    databaseId: databaseId ? uuidFromNotionId(databaseId) : undefined,
    dataSourceId: dataSourceId ? uuidFromNotionId(dataSourceId) : undefined,
  };
}

export function createNotionClient(token: string) {
  return new Client({ auth: token });
}

async function resolveDataSourceId(
  notion: Client,
  databaseId: string,
  dataSourceId?: string,
): Promise<string> {
  if (dataSourceId) return dataSourceId;

  const db = (await notion.databases.retrieve({
    database_id: databaseId,
  })) as DatabaseObjectResponse;

  const first = db.data_sources?.[0]?.id;
  if (!first) {
    throw new Error(
      "Notion database has no data sources. Open the DB in Notion and confirm it is a full database (table), then reconnect the integration.",
    );
  }
  return first;
}

export async function fetchWeeksFromNotion(
  notion: Client,
  databaseId: string,
  dataSourceId?: string,
): Promise<{ weeks: WeekEntry[]; skipped: number }> {
  const sourceId = await resolveDataSourceId(notion, databaseId, dataSourceId);
  const weeks: WeekEntry[] = [];
  let skipped = 0;
  let cursor: string | undefined;

  do {
    const res = await notion.dataSources.query({
      data_source_id: sourceId,
      start_cursor: cursor,
      page_size: 100,
    });

    for (const result of res.results) {
      if (!isFullPage(result as PageObjectResponse | PartialPageObjectResponse)) {
        skipped += 1;
        continue;
      }
      const week = pageToWeek(result as PageObjectResponse);
      if (!week) {
        skipped += 1;
        continue;
      }
      weeks.push(week);
    }

    cursor = res.has_more ? (res.next_cursor ?? undefined) : undefined;
  } while (cursor);

  weeks.sort((a, b) => a.date.localeCompare(b.date));
  return { weeks, skipped };
}

export async function fetchDatabaseSchema(
  notion: Client,
  databaseId: string,
  dataSourceId?: string,
): Promise<{
  title: string;
  dataSourceId: string;
  properties: { name: string; type: string; mapsTo: WeekField | null }[];
}> {
  const sourceId = await resolveDataSourceId(notion, databaseId, dataSourceId);
  const source = (await notion.dataSources.retrieve({
    data_source_id: sourceId,
  })) as DataSourceObjectResponse;

  const title =
    Array.isArray(source.title) && source.title.length > 0
      ? source.title.map((t) => t.plain_text).join("") || "Untitled"
      : "Untitled";

  const properties = Object.entries(source.properties ?? {}).map(
    ([name, prop]) => ({
      name,
      type: prop.type,
      mapsTo: resolveField(name),
    }),
  );

  return { title, dataSourceId: sourceId, properties };
}
