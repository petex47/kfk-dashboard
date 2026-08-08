import { useEffect, useState, type FormEvent } from "react";
import type { WeekEntry } from "../types";

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

type FormState = {
  date: string;
  revenue: string;
  meals: string;
  newcust: string;
  repeatcust: string;
  foodcost: string;
  training: string;
  substack: boolean;
  youtube: boolean;
  note: string;
  // secondary
  leads: string;
  marketing: string;
  cash: string;
  email: string;
  b2b: string;
  hours: string;
};

function emptyForm(): FormState {
  return {
    date: todayISO(),
    revenue: "",
    meals: "",
    newcust: "",
    repeatcust: "",
    foodcost: "",
    training: "",
    substack: false,
    youtube: false,
    note: "",
    leads: "",
    marketing: "",
    cash: "",
    email: "",
    b2b: "",
    hours: "",
  };
}

function fromEntry(w: WeekEntry): FormState {
  const str = (n: number) => (n === 0 ? "" : String(n));
  return {
    date: w.date,
    revenue: str(w.revenue),
    meals: str(w.meals),
    newcust: str(w.newcust),
    repeatcust: str(w.repeatcust),
    foodcost: str(w.foodcost),
    training: str(w.training),
    substack: w.substack,
    youtube: w.youtube,
    note: w.note || "",
    leads: str(w.leads),
    marketing: str(w.marketing),
    cash: str(w.cash),
    email: str(w.email),
    b2b: str(w.b2b),
    hours: str(w.hours),
  };
}

type Props = {
  editing: WeekEntry | null;
  onSave: (row: WeekEntry) => void;
  onCancelEdit: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onClear: () => void;
  onLoadSample: () => void;
  onSyncNotion: () => void | Promise<void>;
  hasData: boolean;
};

function num(v: string): number {
  return parseFloat(v) || 0;
}

export function WeekForm({
  editing,
  onSave,
  onCancelEdit,
  onExport,
  onImport,
  onClear,
  onLoadSample,
  onSyncNotion,
  hasData,
}: Props) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [showMore, setShowMore] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (editing) {
      setForm(fromEntry(editing));
      setShowMore(true);
      document.getElementById("log-week")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [editing]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const row: WeekEntry = {
      date: form.date || todayISO(),
      revenue: num(form.revenue),
      meals: num(form.meals),
      newcust: num(form.newcust),
      repeatcust: num(form.repeatcust),
      leads: num(form.leads),
      foodcost: num(form.foodcost),
      marketing: num(form.marketing),
      cash: num(form.cash),
      email: num(form.email),
      b2b: num(form.b2b),
      hours: num(form.hours),
      training: Math.min(6, Math.max(0, num(form.training))),
      substack: form.substack,
      youtube: form.youtube,
      note: form.note.trim(),
    };
    if (!row.revenue && !row.meals && !row.newcust) {
      alert("Enter at least revenue, meals, or new customers before saving.");
      return;
    }
    onSave(row);
    setForm(emptyForm());
    setShowMore(false);
  }

  function handleCancel() {
    setForm(emptyForm());
    setShowMore(false);
    onCancelEdit();
  }

  const isEdit = Boolean(editing);

  return (
    <section className="card" id="log-week">
      <div className="card-head">
        <h2>{isEdit ? `Edit Week · ${editing!.date}` : "Log This Week"}</h2>
        <p className="empty" style={{ margin: 0, padding: 0 }}>
          Monday = review → adjust → recommit
        </p>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="f_date">Week Ending</label>
            <input
              id="f_date"
              type="date"
              value={form.date}
              onChange={(e) => set("date", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="f_revenue">Revenue ($)</label>
            <input
              id="f_revenue"
              type="number"
              min={0}
              step={1}
              value={form.revenue}
              onChange={(e) => set("revenue", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="f_meals">Meals Sold</label>
            <input
              id="f_meals"
              type="number"
              min={0}
              step={1}
              value={form.meals}
              onChange={(e) => set("meals", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="f_newcust">New Customers</label>
            <input
              id="f_newcust"
              type="number"
              min={0}
              step={1}
              value={form.newcust}
              onChange={(e) => set("newcust", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="f_repeatcust">Repeat / Sub Customers</label>
            <input
              id="f_repeatcust"
              type="number"
              min={0}
              step={1}
              value={form.repeatcust}
              onChange={(e) => set("repeatcust", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="f_foodcost">Food Cost ($)</label>
            <input
              id="f_foodcost"
              type="number"
              min={0}
              step={1}
              value={form.foodcost}
              onChange={(e) => set("foodcost", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="f_training">Training Sessions (of 6)</label>
            <input
              id="f_training"
              type="number"
              min={0}
              max={6}
              step={1}
              value={form.training}
              onChange={(e) => set("training", e.target.value)}
            />
          </div>
          <div className="field checks">
            <label>
              <input
                type="checkbox"
                checked={form.substack}
                onChange={(e) => set("substack", e.target.checked)}
              />
              Substack shipped
            </label>
            <label>
              <input
                type="checkbox"
                checked={form.youtube}
                onChange={(e) => set("youtube", e.target.checked)}
              />
              YouTube shipped
            </label>
          </div>
        </div>

        <div className="field note-field">
          <label htmlFor="f_note">Focus this week</label>
          <textarea
            id="f_note"
            rows={2}
            placeholder="One commitment for the week ahead…"
            value={form.note}
            onChange={(e) => set("note", e.target.value)}
            maxLength={280}
          />
        </div>

        <button
          type="button"
          className="more-toggle"
          onClick={() => setShowMore((s) => !s)}
          aria-expanded={showMore}
        >
          {showMore ? "− Hide secondary fields" : "+ More fields"}
          <span className="more-hint">
            leads, marketing, cash, email, B2B, hours
          </span>
        </button>

        {showMore && (
          <div className="form-grid more-grid">
            <div className="field">
              <label htmlFor="f_leads">Leads / Inquiries</label>
              <input
                id="f_leads"
                type="number"
                min={0}
                step={1}
                value={form.leads}
                onChange={(e) => set("leads", e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="f_marketing">Marketing / Sample Spend ($)</label>
              <input
                id="f_marketing"
                type="number"
                min={0}
                step={1}
                value={form.marketing}
                onChange={(e) => set("marketing", e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="f_cash">Cash In Bank ($)</label>
              <input
                id="f_cash"
                type="number"
                min={0}
                step={1}
                value={form.cash}
                onChange={(e) => set("cash", e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="f_email">Email / Tribe List Total</label>
              <input
                id="f_email"
                type="number"
                min={0}
                step={1}
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="f_b2b">B2B Gym Accounts</label>
              <input
                id="f_b2b"
                type="number"
                min={0}
                step={1}
                value={form.b2b}
                onChange={(e) => set("b2b", e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="f_hours">Hours Worked (KFK)</label>
              <input
                id="f_hours"
                type="number"
                min={0}
                step={1}
                value={form.hours}
                onChange={(e) => set("hours", e.target.value)}
              />
            </div>
          </div>
        )}

        <div className="form-actions">
          <button type="submit" className="btn">
            {isEdit ? "Update Week" : "Save Week"}
          </button>
          {isEdit && (
            <button
              type="button"
              className="btn secondary"
              onClick={handleCancel}
            >
              Cancel Edit
            </button>
          )}
          <button type="button" className="btn secondary" onClick={onExport}>
            Export CSV
          </button>
          <label className="btn secondary" style={{ display: "inline-block" }}>
            Import CSV
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImport(file);
                e.target.value = "";
              }}
            />
          </label>
          <button
            type="button"
            className="btn accent"
            disabled={syncing}
            onClick={async () => {
              setSyncing(true);
              try {
                await onSyncNotion();
              } finally {
                setSyncing(false);
              }
            }}
          >
            {syncing ? "Syncing…" : "Sync from Notion"}
          </button>
          {!hasData && (
            <button
              type="button"
              className="btn secondary"
              onClick={onLoadSample}
            >
              Load Sample Weeks
            </button>
          )}
          {hasData && (
            <button type="button" className="btn danger" onClick={onClear}>
              Clear All Data
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
