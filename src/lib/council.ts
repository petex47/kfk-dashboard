import { TARGETS } from "../data/targets";
import { deriveRow, pct } from "./derive";
import type { CouncilFlag, WeekEntry } from "../types";

export const COUNCIL_VOICES = [
  {
    title: "David Senra would tell you",
    body: "Every great founder he's studied — Rockefeller, Estée Lauder, Edwin Land — knew their unit economics to the penny and reviewed them obsessively, not occasionally. Track food cost % and cash in bank every single week, not when it's convenient. He'd also tell you consistency compounds: the Sunday cook streak and the content streak matter more than any single big week, because repetition is what turns a founder into an operator.",
  },
  {
    title: "Alex Hormozi would tell you",
    body: "Revenue is a vanity number until you know what feeds it. Track leads, lead-to-customer conversion, and CAC — these are your lead measures, revenue is just the lagging result. And retention beats acquisition: a 15x pack customer who stays 6 months is worth more than 5 new one-time buyers. Watch repeat/subscription % like your business depends on it, because it does.",
  },
] as const;

export function buildCouncilFlags(weeks: WeekEntry[]): CouncilFlag[] {
  if (weeks.length === 0) return [];
  const w = weeks[weeks.length - 1];
  const d = deriveRow(w);
  const flags: CouncilFlag[] = [];

  if (d.foodCostPct > TARGETS.foodCostHigh) {
    flags.push({
      type: "bad",
      message: `Food cost is ${pct(d.foodCostPct)} — above the 33% ceiling. Hormozi: fix margin before you chase more volume.`,
    });
  } else if (d.foodCostPct > 0 && d.foodCostPct < TARGETS.foodCostLow) {
    flags.push({
      type: "ok",
      message: `Food cost at ${pct(d.foodCostPct)} — you may have room to increase portion quality or push a premium tier.`,
    });
  } else if (d.foodCostPct >= TARGETS.foodCostLow) {
    flags.push({
      type: "ok",
      message: `Food cost at ${pct(d.foodCostPct)} is inside the 28–33% band. Margin is defended.`,
    });
  }

  if (d.repeatPct < TARGETS.repeatPct && weeks.length > 1) {
    flags.push({
      type: "bad",
      message: `Repeat/subscription customers are only ${pct(d.repeatPct)} of the mix. Hormozi: retention is the metric that makes or breaks recurring revenue — chase it harder than new leads.`,
    });
  }

  if (w.hours > TARGETS.hoursCap) {
    flags.push({
      type: "bad",
      message: `${w.hours} hours logged this week, above your 30-hour cap. Senra: the founder becoming the bottleneck kills the compounding game — protect the constraint.`,
    });
  }

  if (!w.substack || !w.youtube) {
    flags.push({
      type: "bad",
      message:
        "Content streak broken this week. Senra: distribution compounds only if it never stops — the gap is the cost.",
    });
  }

  if (w.revenue > 0 && w.revenue < TARGETS.weeklyRevenue) {
    flags.push({
      type: "bad",
      message: `Revenue $${w.revenue.toLocaleString()} is below the $5K/week path to $20K MRR. Push pack size and B2B — mix of 15x/20x packs is the model, not more 5x customers.`,
    });
  }

  if (w.training < TARGETS.training) {
    flags.push({
      type: "bad",
      message: `Only ${w.training}/6 training sessions. Law 1: if training slips → everything else slows down. Your body is the product demo.`,
    });
  }

  return flags;
}
