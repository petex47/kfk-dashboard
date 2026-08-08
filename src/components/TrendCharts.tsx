import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Chart, Bar, Line } from "react-chartjs-2";
import { TARGETS } from "../data/targets";
import { deriveRow } from "../lib/derive";
import type { WeekEntry } from "../types";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler,
);

type Props = {
  weeks: WeekEntry[];
};

const commonOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { font: { family: "'Space Grotesk', monospace", size: 11 } } },
  },
};

export function TrendCharts({ weeks }: Props) {
  if (weeks.length === 0) {
    return (
      <section className="card">
        <h2>Trends</h2>
        <div className="empty">Charts appear after you log your first week.</div>
      </section>
    );
  }

  const labels = weeks.map((w) => w.date);
  const derived = weeks.map(deriveRow);

  return (
    <section className="card">
      <h2>Trends</h2>
      <div className="chart-row">
        <div className="chart-box">
          <Chart
            type="bar"
            data={{
              labels,
              datasets: [
                {
                  type: "bar" as const,
                  label: "Weekly Revenue",
                  data: weeks.map((w) => w.revenue),
                  backgroundColor: "#E8C84A",
                },
                {
                  type: "line" as const,
                  label: "Target ($5K/wk)",
                  data: labels.map(() => TARGETS.weeklyRevenue),
                  borderColor: "#0A0A0A",
                  borderDash: [5, 4],
                  pointRadius: 0,
                  borderWidth: 2,
                },
              ],
            }}
            options={{
              ...commonOptions,
              plugins: {
                ...commonOptions.plugins,
                title: { display: true, text: "Weekly Revenue vs Target" },
              },
            }}
          />
        </div>
        <div className="chart-box">
          <Line
            data={{
              labels,
              datasets: [
                {
                  label: "Food Cost %",
                  data: derived.map((d) => d.foodCostPct),
                  borderColor: "#b8860b",
                  backgroundColor: "rgba(184,134,11,0.15)",
                  fill: true,
                  tension: 0.25,
                },
                {
                  label: "Band Low (28%)",
                  data: labels.map(() => TARGETS.foodCostLow),
                  borderColor: "#ccc",
                  pointRadius: 0,
                  borderDash: [3, 3],
                },
                {
                  label: "Band High (33%)",
                  data: labels.map(() => TARGETS.foodCostHigh),
                  borderColor: "#ccc",
                  pointRadius: 0,
                  borderDash: [3, 3],
                },
              ],
            }}
            options={{
              ...commonOptions,
              plugins: {
                ...commonOptions.plugins,
                title: { display: true, text: "Food Cost % (Target 28–33%)" },
              },
            }}
          />
        </div>
      </div>
      <div className="chart-row">
        <div className="chart-box">
          <Bar
            data={{
              labels,
              datasets: [
                {
                  label: "New Customers",
                  data: weeks.map((w) => w.newcust),
                  backgroundColor: "#0A0A0A",
                },
                {
                  label: "Repeat/Sub Customers",
                  data: weeks.map((w) => w.repeatcust),
                  backgroundColor: "#E8C84A",
                },
              ],
            }}
            options={{
              ...commonOptions,
              scales: { x: { stacked: true }, y: { stacked: true } },
              plugins: {
                ...commonOptions.plugins,
                title: { display: true, text: "New vs Repeat Customers" },
              },
            }}
          />
        </div>
        <div className="chart-box">
          <Line
            data={{
              labels,
              datasets: [
                {
                  label: "Email / Tribe List",
                  data: weeks.map((w) => w.email),
                  borderColor: "#2f7a3d",
                  backgroundColor: "rgba(47,122,61,0.12)",
                  fill: true,
                  tension: 0.25,
                },
              ],
            }}
            options={{
              ...commonOptions,
              plugins: {
                ...commonOptions.plugins,
                title: { display: true, text: "Tribe / Email List Growth" },
              },
            }}
          />
        </div>
      </div>
    </section>
  );
}
