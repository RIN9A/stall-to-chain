export const STAGE_ORDER = ["stall", "shop", "chain"] as const;
export type Stage = (typeof STAGE_ORDER)[number];

type StageConfig = {
  title: string; 
  maxStock: number;         // лимит склада на один товар
  customersPerDay: number;  // покупатель в день на одну точку
  rentPerDay: number;       // аренда одной точки
  requiredRevenue: number;  // выручка за все время для перехода на этап 
  upgradeCost: number;      // стоимость перехода
};

export const STAGES: Record<Stage, StageConfig> = {
  stall: {
    title: "Ларёк",
    maxStock: 50,
    customersPerDay: 15,
    rentPerDay: 300,
    requiredRevenue: 0,
    upgradeCost: 0,
  },
  shop: {
    title: "Магазин",
    maxStock: 200,
    customersPerDay: 40,
    rentPerDay: 1_000,
    requiredRevenue: 30_000,
    upgradeCost: 15_000,
  },
  chain: {
    title: "Торговая сеть",
    maxStock: 200,
    customersPerDay: 40,
    rentPerDay: 1_000,
    requiredRevenue: 150_000,
    upgradeCost: 50_000,
  },
};

export const START_CASH = 5_000;
export const FORECAST_START = 5;
export const MAX_STORES = 3;
