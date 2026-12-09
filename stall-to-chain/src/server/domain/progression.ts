import { MAX_STORES, STAGES, type Stage } from "./stages";

export type Expansion = {
  kind: "shop" | "store"; // ремонт ларька или новая точка
  title: string;
  cost: number;
  requiredRevenue: number;
  unlocks: string[];
};

export function nextExpansion(
  stage: Stage,
  storesCount: number,
): Expansion | null {
  if (stage === "stall") {
    const shop = STAGES.shop;
    return {
      kind: "shop",
      title: "Перестроить ларёк в магазин",
      cost: shop.upgradeCost,
      requiredRevenue: shop.requiredRevenue,
      unlocks: [
        "8 товаров вместо 4",
        `склад до ${shop.maxStock} шт. на товар`,
        `${shop.customersPerDay} покупателей в день`,
        "правила автоматизации закупок",
      ],
    };
  }

  if (storesCount >= MAX_STORES) return null;

  const chain = STAGES.chain;
  return {
    kind: "store",
    title: `Открыть точку №${storesCount + 1}`,
    cost: chain.upgradeCost,
    requiredRevenue: chain.requiredRevenue,
    unlocks: [
      "отдельный склад, история и прогноз спроса",
      `ещё ${chain.customersPerDay} покупателей в день`,
      "отчёт по каждой точке сети",
    ],
  };
}

export function expansionBlockers(
  expansion: Expansion,
  revenue: number,
  cash: number,
) {
  const blockers: string[] = [];
  if (revenue < expansion.requiredRevenue) {
    blockers.push(
      `Нужна выручка ${expansion.requiredRevenue} р, сейчас ${revenue} р`,
    );
  }
  if (cash < expansion.cost) {
    blockers.push(`Нужно ${expansion.cost} р в кассе, сейчас ${cash} р`);
  }
  return blockers;
}
