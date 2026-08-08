import { TARGETS } from "../data/targets";
import {
  delta,
  deriveRow,
  formatDelta,
  money,
  pct,
} from "../lib/derive";
import type { KpiStatus, WeekEntry } from "../types";

type Props = {
  weeks: WeekEntry[];
};

type KpiItem = {
  label: string;
  value: string | number;
  status: KpiStatus;
  target: string;
  deltaText: string;
  deltaClass: string;
};

function deltaClass(good: boolean | null, dir: string): string {
  if (dir === "none" || dir === "flat" || good === null) return "delta mute";
  return good ? "delta up" : "delta down";
}

export function KpiGrid({ weeks }: Props) {
  if (weeks.length === 0) {
    return (
      <section className="card">
        <h2>This Week&apos;s Numbers</h2>
        <div className="empty">Log your first week to see KPIs.</div>
      </section>
    );
  }

  const w = weeks[weeks.length - 1];
  const prev = weeks.length > 1 ? weeks[weeks.length - 2] : undefined;
  const d = deriveRow(w);
  const pd = prev ? deriveRow(prev) : undefined;

  const revD = formatDelta(delta(w.revenue, prev?.revenue), { money: true });
  const mealsD = formatDelta(delta(w.meals, prev?.meals));
  const aovD = formatDelta(delta(d.aov, pd?.aov), { money: true });
  const fcD = formatDelta(delta(d.foodCostPct, pd?.foodCostPct), {
    pctPts: true,
    invertGood: true,
  });
  const marginD = formatDelta(delta(d.margin, pd?.margin), { money: true });
  const newD = formatDelta(delta(w.newcust, prev?.newcust));
  const convD = formatDelta(delta(d.conversion, pd?.conversion), {
    pctPts: true,
  });
  const cacD = formatDelta(delta(d.cac, pd?.cac), {
    money: true,
    invertGood: true,
  });
  const repD = formatDelta(delta(d.repeatPct, pd?.repeatPct), { pctPts: true });
  const emailDelta = delta(w.email, prev?.email);
  const emailFmt = formatDelta(emailDelta);
  const emailStatus: KpiStatus =
    emailDelta === null
      ? ""
      : emailDelta >= TARGETS.emailGrowth
        ? "ok"
        : emailDelta > 0
          ? "warn"
          : "bad";
  const b2bD = formatDelta(delta(w.b2b, prev?.b2b));
  const cashD = formatDelta(delta(w.cash, prev?.cash), { money: true });
  const hoursD = formatDelta(delta(w.hours, prev?.hours), { invertGood: true });
  const trainD = formatDelta(delta(w.training, prev?.training));
  const contentNow = (w.substack ? 1 : 0) + (w.youtube ? 1 : 0);
  const contentPrev = prev
    ? (prev.substack ? 1 : 0) + (prev.youtube ? 1 : 0)
    : undefined;
  const contentD = formatDelta(delta(contentNow, contentPrev));

  const items: KpiItem[] = [
    {
      label: "Revenue",
      value: money(w.revenue),
      status: w.revenue >= TARGETS.weeklyRevenue ? "ok" : "warn",
      target: `Target: ${money(TARGETS.weeklyRevenue)}/wk`,
      deltaText: revD.text,
      deltaClass: deltaClass(revD.good, revD.dir),
    },
    {
      label: "Meals Sold",
      value: w.meals,
      status: "",
      target: "",
      deltaText: mealsD.text,
      deltaClass: deltaClass(mealsD.good, mealsD.dir),
    },
    {
      label: "Avg Order Value",
      value: money(d.aov),
      status: "",
      target: `${d.totalCust} customers`,
      deltaText: aovD.text,
      deltaClass: deltaClass(aovD.good, aovD.dir),
    },
    {
      label: "Food Cost %",
      value: pct(d.foodCostPct),
      status:
        d.foodCostPct >= TARGETS.foodCostLow &&
        d.foodCostPct <= TARGETS.foodCostHigh
          ? "ok"
          : d.foodCostPct > TARGETS.foodCostHigh
            ? "bad"
            : "warn",
      target: "Target 28–33%",
      deltaText: fcD.text,
      deltaClass: deltaClass(fcD.good, fcD.dir),
    },
    {
      label: "Gross Margin",
      value: `${money(d.margin)} (${pct(d.marginPct)})`,
      status: d.marginPct >= TARGETS.marginPct ? "ok" : "warn",
      target: "Target ~40%+",
      deltaText: marginD.text,
      deltaClass: deltaClass(marginD.good, marginD.dir),
    },
    {
      label: "New Customers",
      value: w.newcust,
      status: w.newcust >= TARGETS.newCustomers ? "ok" : "warn",
      target: `Target: ${TARGETS.newCustomers}+/wk`,
      deltaText: newD.text,
      deltaClass: deltaClass(newD.good, newD.dir),
    },
    {
      label: "Lead → Customer",
      value: pct(d.conversion),
      status: "",
      target: `${w.leads} leads logged`,
      deltaText: convD.text,
      deltaClass: deltaClass(convD.good, convD.dir),
    },
    {
      label: "CAC",
      value: d.cac > 0 ? money(d.cac) : "—",
      status: "",
      target: "per new customer",
      deltaText: cacD.text,
      deltaClass: deltaClass(cacD.good, cacD.dir),
    },
    {
      label: "Repeat / Sub %",
      value: pct(d.repeatPct),
      status: d.repeatPct >= TARGETS.repeatPct ? "ok" : "warn",
      target: "Target 80%+",
      deltaText: repD.text,
      deltaClass: deltaClass(repD.good, repD.dir),
    },
    {
      label: "Email List",
      value: w.email,
      status: emailStatus,
      target:
        emailDelta !== null
          ? `+${emailDelta} this week · target +${TARGETS.emailGrowth}/wk`
          : `Target: +${TARGETS.emailGrowth}/wk`,
      deltaText: emailFmt.text,
      deltaClass: deltaClass(emailFmt.good, emailFmt.dir),
    },
    {
      label: "B2B Accounts",
      value: w.b2b,
      status: "",
      target: "Highest-leverage move",
      deltaText: b2bD.text,
      deltaClass: deltaClass(b2bD.good, b2bD.dir),
    },
    {
      label: "Cash In Bank",
      value: money(w.cash),
      status: "",
      target: "Senra: know this cold",
      deltaText: cashD.text,
      deltaClass: deltaClass(cashD.good, cashD.dir),
    },
    {
      label: "Hours Worked",
      value: w.hours,
      status: w.hours <= TARGETS.hoursCap ? "ok" : "bad",
      target: `Cap: ${TARGETS.hoursCap}h`,
      deltaText: hoursD.text,
      deltaClass: deltaClass(hoursD.good, hoursD.dir),
    },
    {
      label: "Training Sessions",
      value: `${w.training} / 6`,
      status: w.training >= TARGETS.training ? "ok" : "warn",
      target: "Non-negotiable",
      deltaText: trainD.text,
      deltaClass: deltaClass(trainD.good, trainD.dir),
    },
    {
      label: "Content Shipped",
      value: `${contentNow} / 2`,
      status: w.substack && w.youtube ? "ok" : "warn",
      target: "Substack + YouTube",
      deltaText: contentD.text,
      deltaClass: deltaClass(contentD.good, contentD.dir),
    },
  ];

  return (
    <section className="card">
      <div className="card-head">
        <h2>This Week&apos;s Numbers</h2>
        {prev ? (
          <p className="empty" style={{ margin: 0, padding: 0 }}>
            vs week ending {prev.date}
          </p>
        ) : (
          <p className="empty" style={{ margin: 0, padding: 0 }}>
            Log a second week to unlock WoW deltas
          </p>
        )}
      </div>
      <div className="kpi-grid">
        {items.map((it) => (
          <div key={it.label} className={`kpi ${it.status}`}>
            <div className="v">{it.value}</div>
            <div className="l">{it.label}</div>
            <div className={it.deltaClass}>{it.deltaText}</div>
            {it.target ? <div className="t">{it.target}</div> : null}
          </div>
        ))}
      </div>
    </section>
  );
}
