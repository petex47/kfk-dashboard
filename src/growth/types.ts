/** Mirrors api/growth.ts (kept separate so the browser bundle has no Node types). */
export type Cook = {
  date: string;
  name: string;
  revenue: number | null;
  orders: number | null;
  mealsSold: number | null;
  mealsMade: number | null;
};

export type GrowthPayload = {
  source: "notion";
  fetchedAt: string;
  cooks: Cook[];
  excluded: string[];
  preNotion: { revenue: number; label: string };
};
