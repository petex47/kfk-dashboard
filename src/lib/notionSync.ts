import type { WeekEntry } from "../types";

export type NotionStatus = {
  configured: boolean;
  hasToken: boolean;
  hasDatabaseId: boolean;
};

export type NotionSyncResult = {
  weeks: WeekEntry[];
  count: number;
  skipped: number;
};

export async function fetchNotionStatus(): Promise<NotionStatus> {
  const res = await fetch("/api/notion/status");
  if (!res.ok) throw new Error("Could not reach Notion sync status.");
  return res.json() as Promise<NotionStatus>;
}

export async function syncWeeksFromNotion(): Promise<NotionSyncResult> {
  const res = await fetch("/api/notion/weeks");
  const data = (await res.json()) as NotionSyncResult & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Notion sync failed (${res.status})`);
  }
  return data;
}
