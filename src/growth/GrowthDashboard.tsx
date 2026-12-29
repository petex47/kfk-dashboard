import { useEffect, useMemo, useState } from "react";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Bar, Line } from "react-chartjs-2";
import "./growth.css";
import type { GrowthPayload } from "./types";
import { computeStats, fmtDate, fmtMonth, fmtShort, money, num, parseDay } from "./stats";
import { computeGoals } from "./goals";

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Filler, Tooltip);

const GOLD = "#F2C14E";
const GRID = "rgba(255,255,255,0.06)";
const TICK = "rgba(255,255,255,0.55)";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: GrowthPayload };

export function GrowthDashboard() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let alive = true;
    fetch("/api/growth")
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error || `Request failed (${r.status})`);
        return body as GrowthPayload;
      })
      .then((data) => alive && setState({ status: "ready", data }))
      .catch((e: unknown) =>
        alive && setState({ status: "error", message: e instanceof Error ? e.message : String(e) }),
      );
    return () => {
      alive = false;
    };
  }, []);

  const stats = useMemo(
    () => (state.status === "ready" ? computeStats(state.data) : null),
    [state],
  );
  const goalRows = useMemo(
    () =>
      state.status === "ready" && state.data.goals
        ? computeGoals(state.data.cooks, state.data.goals)
        : [],
    [state],
  );

  return (
    <div className="growth">
      <header className="g-header">
        <div>
          <p className="g-eyebrow">Kaizen Fuel Kitchen · San Antonio, TX · Performance Meal Prep</p>
          <h1 className="g-title">
            <span>KFK Growth</span>
            <span className="gold">Dashboard</span>
          </h1>
        </div>
        <div className="g-header-right">
          <p className="g-tagline">
            Train. <span className="gold">Fuel.</span> Build.
          </p>
          {stats && state.status === "ready" && (
            <p className="g-range">
              {fmtMonth(stats.first.date.slice(0, 7)).replace(" ", " 20")} → {fmtDate(stats.latest.date)} cook ·
              live from Notion · checked{" "}
              {new Date(state.data.fetchedAt).toLocaleString("en-US", {
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })}
            </p>
          )}
        </div>
      </header>
      <div className="g-rule" />

      {state.status === "loading" && <p className="g-msg">Pulling your cooks from Notion…</p>}
      {state.status === "error" && (
        <div className="g-msg g-error">
          <strong>Couldn't read Notion.</strong> {state.message}
          <br />
          Check that NOTION_TOKEN is set in Vercel and the KFK Production ARCHIVE is connected to that
          integration.
        </div>
      )}
      {state.status === "ready" && !stats && <p className="g-msg">No cooks found in Notion yet.</p>}

      {stats && (
        <>
          {stats.missingRevenue.length > 0 && (
            <div className="g-notice">
              Revenue ($) is blank in Notion for{" "}
              {stats.missingRevenue.map((c) => fmtShort(c.date)).join(", ")}. Fill it in on those
              production pages and it shows up here; meals and orders already count.
            </div>
          )}

          <section className="g-cards">
            <article className="g-card hero">
              <h3>All-time revenue</h3>
              <p className="big">{money(stats.allTime)}</p>
              <p className="sub">
                <strong>{money(stats.allTime, true)}</strong> · {fmtShort(stats.first.date)} →{" "}
                {fmtShort(stats.latest.date)} · <strong>{stats.revenueCooks.length} cooks</strong>
                {stats.preNotion.revenue > 0 && (
                  <> + {money(stats.preNotion.revenue)} {stats.preNotion.label.toLowerCase()}</>
                )}
              </p>
            </article>
            <article className="g-card">
              <h3>Last 12 months</h3>
              <p className="big">{money(stats.last12.total)}</p>
              <p className="sub">
                Cooks {fmtShort(stats.last12.from)} → {fmtShort(stats.last12.to)} ({stats.last12.count}{" "}
                cooks)
              </p>
            </article>
            <article className="g-card">
              <h3>Best week</h3>
              <p className="big">{stats.best ? money(stats.best.revenue ?? 0) : "—"}</p>
              {stats.best && (
                <p className="sub">
                  <strong>{fmtShort(stats.best.date)}</strong> cook · {stats.best.orders ?? "?"} orders ·{" "}
                  {stats.best.mealsSold ?? "?"} meals sold
                </p>
              )}
            </article>
            <article className="g-card">
              <h3>Avg per cook</h3>
              <p className="big">{money(stats.avg.avg)}</p>
              <p className="sub">
                <strong>{stats.avg.year}</strong> ({stats.avg.count} cooks)
                {stats.avg.prevCount > 0 && (
                  <>
                    {" "}
                    vs <strong>{money(stats.avg.prevAvg)}</strong> in {stats.avg.prevYear} (
                    {stats.avg.prevCount} cooks)
                  </>
                )}
                {stats.avg.change != null && (
                  <span className="gold">
                    {" "}
                    · {stats.avg.change >= 0 ? "+" : ""}
                    {Math.round(stats.avg.change * 100)}%
                  </span>
                )}
              </p>
            </article>
            <article className="g-card">
              <h3>Meals sold</h3>
              <p className="big">{num(stats.meals.sold)}</p>
              <p className="sub">
                <strong>{num(stats.meals.made)}</strong> made · cooks with both counts ({stats.meals.withCounts}{" "}
                of {stats.cooks.length})
              </p>
            </article>
            <article className="g-card">
              <h3>Record day</h3>
              <p className="big">{stats.record?.mealsMade ?? "—"}</p>
              {stats.record && (
                <p className="sub">
                  Meals made for the <strong>{fmtDate(stats.record.date)}</strong> cook (
                  {stats.record.mealsSold ?? "?"} sold, {stats.record.orders ?? "?"} orders)
                </p>
              )}
            </article>
          </section>

          <section className="g-milestones">
            {stats.milestones.map((m, i) => (
              <article key={m.title} className="g-milestone">
                <span className="g-ms-num">{String(i + 1).padStart(2, "0")}</span>
                <p className="g-ms-date">{fmtDate(m.date)}</p>
                <h4>{m.title}</h4>
                <p>{m.body}</p>
              </article>
            ))}
          </section>

          {goalRows.length > 0 && (
            <section className="g-goals">
              <h2>
                2027 <span className="gold">Goals</span>
              </h2>
              <p className="sub">Progress worked out from your Notion production pages each time this page loads</p>
              <div className="g-goal-grid">
                {goalRows.map((g) => (
                  <article key={g.title} className={`g-goal${g.hit ? " hit" : ""}`}>
                    <div className="g-goal-top">
                      <span>{g.title}</span>
                      <b>{g.value}</b>
                    </div>
                    <div className="g-goal-bar">
                      <i style={{ width: `${g.fraction * 100}%` }} />
                      {g.marker != null && (
                        <em style={{ left: `${g.marker * 100}%` }} title="Floor" />
                      )}
                    </div>
                    <p>{g.detail}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          <section className="g-charts">
            <article className="g-panel">
              <h2>
                Monthly <span className="gold">Revenue</span>
              </h2>
              <p className="sub">Revenue by cook month, from Notion production pages</p>
              <div className="g-chart">
                <Bar
                  data={{
                    labels: stats.monthly.map((m) => fmtMonth(m.key)),
                    datasets: [
                      {
                        data: stats.monthly.map((m) => Math.round(m.revenue)),
                        backgroundColor: GOLD,
                        borderRadius: 2,
                      },
                    ],
                  }}
                  options={{
                    maintainAspectRatio: false,
                    plugins: {
                      tooltip: {
                        callbacks: {
                          label: (ctx) =>
                            `${money(Number(ctx.raw))} · ${stats.monthly[ctx.dataIndex].cooks} cooks`,
                        },
                      },
                    },
                    scales: {
                      x: { grid: { display: false }, ticks: { color: TICK } },
                      y: {
                        grid: { color: GRID },
                        ticks: { color: TICK, callback: (v) => `$${Number(v) / 1000}K` },
                      },
                    },
                  }}
                />
              </div>
            </article>
            <article className="g-panel">
              <h2>
                Cumulative <span className="gold">Revenue</span>
              </h2>
              <p className="sub">
                Running all-time total by cook week, to <strong>{money(stats.allTime, true)}</strong>
              </p>
              <div className="g-chart">
                <Line
                  data={{
                    labels: stats.cumulative.map((p) => fmtShort(p.date)),
                    datasets: [
                      {
                        data: stats.cumulative.map((p) => Math.round(p.total)),
                        borderColor: GOLD,
                        backgroundColor: "rgba(242,193,78,0.18)",
                        fill: true,
                        pointRadius: 0,
                        tension: 0.25,
                      },
                      {
                        data: stats.cumulative.map(() => 100000),
                        borderColor: "#E8594F",
                        borderDash: [6, 6],
                        borderWidth: 1.5,
                        pointRadius: 0,
                        fill: false,
                      },
                    ],
                  }}
                  options={{
                    maintainAspectRatio: false,
                    plugins: {
                      tooltip: {
                        filter: (item) => item.datasetIndex === 0,
                        callbacks: { label: (ctx) => money(Number(ctx.raw)) },
                      },
                    },
                    scales: {
                      x: { grid: { display: false }, ticks: { color: TICK, maxTicksLimit: 8 } },
                      y: {
                        grid: { color: GRID },
                        ticks: { color: TICK, callback: (v) => `$${Number(v) / 1000}K` },
                      },
                    },
                  }}
                />
              </div>
            </article>
          </section>

          <footer className="g-foot">
            Every number comes from the KFK Production ARCHIVE in Notion each time this page loads
            (refreshed at most every 10 minutes).{" "}
            {state.status === "ready" && state.data.excluded.length > 0 && (
              <>Skipped pages: {state.data.excluded.join(", ")}. </>
            )}
            {stats.preNotion.revenue > 0 &&
              `${stats.preNotion.label} (${money(stats.preNotion.revenue, true)}) is a fixed amount set in Vercel. `}
            Last cook {fmtDate(stats.latest.date)} ·{" "}
            {Math.round((Date.now() - parseDay(stats.latest.date).getTime()) / 86400000)} days ago.{" "}
            <a href="?view=founder">Founder scorecard →</a>
          </footer>
        </>
      )}
    </div>
  );
}
