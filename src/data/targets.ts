export const TARGETS = {
  weeklyRevenue: 5000,
  foodCostLow: 28,
  foodCostHigh: 33,
  newCustomers: 5,
  repeatPct: 80,
  emailGrowth: 10,
  hoursCap: 30,
  training: 6,
  monthlyRevenue: 20000,
  marginPct: 40,
} as const;

export type TargetKey = keyof typeof TARGETS;
