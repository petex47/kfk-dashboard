export type WeekEntry = {
  date: string;
  revenue: number;
  meals: number;
  newcust: number;
  repeatcust: number;
  leads: number;
  foodcost: number;
  marketing: number;
  cash: number;
  email: number;
  b2b: number;
  hours: number;
  training: number;
  substack: boolean;
  youtube: boolean;
  /** Founder focus note for the week ahead */
  note: string;
};

export type DerivedMetrics = {
  totalCust: number;
  aov: number;
  foodCostPct: number;
  margin: number;
  marginPct: number;
  conversion: number;
  cac: number;
  repeatPct: number;
};

export type KpiStatus = "ok" | "warn" | "bad" | "";

export type CouncilFlag = {
  type: "ok" | "bad";
  message: string;
};
