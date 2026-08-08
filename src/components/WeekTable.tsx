import { deriveRow, money, pct } from "../lib/derive";
import type { WeekEntry } from "../types";

type Props = {
  weeks: WeekEntry[];
  editingDate: string | null;
  onEdit: (week: WeekEntry) => void;
  onDelete: (date: string) => void;
};

export function WeekTable({ weeks, editingDate, onEdit, onDelete }: Props) {
  const rows = [...weeks].reverse();

  return (
    <section className="card">
      <div className="card-head">
        <h2>Weekly Log</h2>
        <p className="empty" style={{ margin: 0, padding: 0 }}>
          Click a row to edit
        </p>
      </div>
      {weeks.length === 0 ? (
        <div className="empty">
          No weeks logged yet. Fill out the form above and hit Save Week to start
          your Monday review habit.
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Week</th>
                <th>Revenue</th>
                <th>Meals</th>
                <th>New</th>
                <th>Repeat</th>
                <th>Leads</th>
                <th>Food Cost</th>
                <th>FC%</th>
                <th>Cash</th>
                <th>List</th>
                <th>B2B</th>
                <th>Hrs</th>
                <th>Train</th>
                <th>Content</th>
                <th>Focus</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((w) => {
                const d = deriveRow(w);
                const active = editingDate === w.date;
                return (
                  <tr
                    key={w.date}
                    className={active ? "row-active" : "row-clickable"}
                    onClick={() => onEdit(w)}
                    title="Click to edit this week"
                  >
                    <td>{w.date}</td>
                    <td>{money(w.revenue)}</td>
                    <td>{w.meals}</td>
                    <td>{w.newcust}</td>
                    <td>{w.repeatcust}</td>
                    <td>{w.leads}</td>
                    <td>{money(w.foodcost)}</td>
                    <td>{pct(d.foodCostPct)}</td>
                    <td>{money(w.cash)}</td>
                    <td>{w.email}</td>
                    <td>{w.b2b}</td>
                    <td>{w.hours}</td>
                    <td>{w.training}/6</td>
                    <td>
                      {(w.substack ? 1 : 0) + (w.youtube ? 1 : 0)}/2
                    </td>
                    <td className="note-cell" title={w.note || undefined}>
                      {w.note
                        ? w.note.length > 28
                          ? w.note.slice(0, 28) + "…"
                          : w.note
                        : "—"}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="del-btn"
                        title="Delete week"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Delete week ending ${w.date}?`)) {
                            onDelete(w.date);
                          }
                        }}
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
