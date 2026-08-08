import { useCallback, useEffect, useMemo, useState } from "react";
import { Header } from "./components/Header";
import { WeekForm } from "./components/WeekForm";
import { KpiGrid } from "./components/KpiGrid";
import { TrendCharts } from "./components/TrendCharts";
import { CouncilRead } from "./components/CouncilRead";
import { WeekTable } from "./components/WeekTable";
import { SAMPLE_WEEKS } from "./data/sampleWeeks";
import { downloadCsv, parseCsv } from "./lib/csv";
import { monthlyRunRate } from "./lib/derive";
import {
  deleteWeek,
  loadWeeks,
  saveWeeks,
  upsertWeek,
} from "./lib/storage";
import { syncWeeksFromNotion } from "./lib/notionSync";
import type { WeekEntry } from "./types";

export default function App() {
  const [weeks, setWeeks] = useState<WeekEntry[]>(() => loadWeeks());
  const [toast, setToast] = useState<string | null>(null);
  const [editing, setEditing] = useState<WeekEntry | null>(null);

  const persist = useCallback((next: WeekEntry[]) => {
    setWeeks(next);
    saveWeeks(next);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const runRate = useMemo(() => {
    if (weeks.length === 0) return 0;
    return monthlyRunRate(weeks[weeks.length - 1].revenue);
  }, [weeks]);

  const lastNote = useMemo(() => {
    if (weeks.length === 0) return undefined;
    const n = weeks[weeks.length - 1].note?.trim();
    return n || undefined;
  }, [weeks]);

  function handleSave(row: WeekEntry) {
    const next = upsertWeek(weeks, row);
    persist(next);
    setEditing(null);
    showToast(editing ? "Week updated" : "Week saved");
  }

  function handleDelete(date: string) {
    persist(deleteWeek(weeks, date));
    if (editing?.date === date) setEditing(null);
    showToast("Week deleted");
  }

  function handleExport() {
    if (weeks.length === 0) {
      alert("Nothing to export yet.");
      return;
    }
    downloadCsv(weeks);
    showToast("CSV exported");
  }

  async function handleImport(file: File) {
    try {
      const text = await file.text();
      const rows = parseCsv(text);
      if (rows.length === 0) {
        alert("No valid rows found in that CSV.");
        return;
      }
      let next = [...weeks];
      for (const row of rows) next = upsertWeek(next, row);
      persist(next);
      showToast(`Imported ${rows.length} week(s)`);
    } catch {
      alert("Could not read that file.");
    }
  }

  function handleClear() {
    if (
      !confirm(
        "This clears every logged week from this dashboard. Are you sure?",
      )
    ) {
      return;
    }
    persist([]);
    setEditing(null);
    showToast("All data cleared");
  }

  function handleLoadSample() {
    let next = [...weeks];
    for (const row of SAMPLE_WEEKS) next = upsertWeek(next, row);
    persist(next);
    showToast("Sample weeks loaded");
  }

  async function handleSyncNotion() {
    try {
      const { weeks: remote, count, skipped } = await syncWeeksFromNotion();
      if (count === 0) {
        alert(
          skipped > 0
            ? `Notion returned ${skipped} row(s) but none had a usable Week Ending date. Check property names via /api/notion/schema`
            : "No weeks found in the Notion database yet.",
        );
        return;
      }
      let next = [...weeks];
      for (const row of remote) next = upsertWeek(next, row);
      persist(next);
      showToast(
        skipped > 0
          ? `Synced ${count} week(s) · skipped ${skipped}`
          : `Synced ${count} week(s) from Notion`,
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Notion sync failed.");
    }
  }

  return (
    <div className="app">
      <Header monthlyRunRate={runRate} lastNote={lastNote} />
      <WeekForm
        editing={editing}
        onSave={handleSave}
        onCancelEdit={() => setEditing(null)}
        onExport={handleExport}
        onImport={handleImport}
        onClear={handleClear}
        onLoadSample={handleLoadSample}
        onSyncNotion={handleSyncNotion}
        hasData={weeks.length > 0}
      />
      <KpiGrid weeks={weeks} />
      <TrendCharts weeks={weeks} />
      <CouncilRead weeks={weeks} />
      <WeekTable
        weeks={weeks}
        editingDate={editing?.date ?? null}
        onEdit={setEditing}
        onDelete={handleDelete}
      />
      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}
