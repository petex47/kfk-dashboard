import type { WeekEntry } from "../types";

const HEADERS = [
  "date",
  "revenue",
  "meals",
  "newcust",
  "repeatcust",
  "leads",
  "foodcost",
  "marketing",
  "cash",
  "email",
  "b2b",
  "hours",
  "training",
  "substack",
  "youtube",
  "note",
] as const;

type Header = (typeof HEADERS)[number];

function escapeCsv(v: string): string {
  if (/[",\n\r]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

function cell(w: WeekEntry, h: Header): string {
  const v = w[h];
  if (typeof v === "boolean") return v ? "true" : "false";
  if (h === "note") return escapeCsv(String(v ?? ""));
  return String(v ?? "");
}

export function weeksToCsv(weeks: WeekEntry[]): string {
  const rows = [HEADERS.join(",")].concat(
    weeks.map((w) => HEADERS.map((h) => cell(w, h)).join(",")),
  );
  return rows.join("\n");
}

export function downloadCsv(weeks: WeekEntry[], filename = "kfk_weekly_numbers.csv"): void {
  const blob = new Blob([weeksToCsv(weeks)], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function parseBool(v: string): boolean {
  const s = v.trim().toLowerCase();
  return s === "true" || s === "1" || s === "yes";
}

/** Split a CSV line respecting simple quoted fields. */
function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export function parseCsv(text: string): WeekEntry[] {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const idx = (name: Header) => headers.indexOf(name);

  return lines
    .slice(1)
    .map((line) => {
      const cols = splitCsvLine(line);
      const get = (name: Header) => {
        const i = idx(name);
        return i >= 0 ? (cols[i] ?? "").trim() : "";
      };
      return {
        date: get("date"),
        revenue: parseFloat(get("revenue")) || 0,
        meals: parseFloat(get("meals")) || 0,
        newcust: parseFloat(get("newcust")) || 0,
        repeatcust: parseFloat(get("repeatcust")) || 0,
        leads: parseFloat(get("leads")) || 0,
        foodcost: parseFloat(get("foodcost")) || 0,
        marketing: parseFloat(get("marketing")) || 0,
        cash: parseFloat(get("cash")) || 0,
        email: parseFloat(get("email")) || 0,
        b2b: parseFloat(get("b2b")) || 0,
        hours: parseFloat(get("hours")) || 0,
        training: parseFloat(get("training")) || 0,
        substack: parseBool(get("substack")),
        youtube: parseBool(get("youtube")),
        note: get("note"),
      };
    })
    .filter((w) => w.date);
}
