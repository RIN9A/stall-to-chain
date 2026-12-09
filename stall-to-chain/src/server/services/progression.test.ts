import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type DB } from "@/server/db/client";
import { getState, listOperations, listStock } from "@/server/db/repo";
import { getGameView, resetGame } from "./game";
import { purchaseProduct, sellProduct, withdrawCash } from "./operations";
import { expand, getProgress } from "./progression";
import { getReport, reconcile } from "./reports";

const WATER = { storeId: 1, productId: 1 }; // 30 р → 50 р
let db: DB;

function earn(cycles: number, qty: number) {
  for (let i = 0; i < cycles; i++) {
    purchaseProduct(db, { ...WATER, qty });
    sellProduct(db, { ...WATER, qty });
  }
}

beforeEach(() => {
  db = createDb(":memory:");
});

describe("развитие бизнеса", () => {
  it("без выручки расширение недоступно и объясняет почему", () => {
    expect(getProgress(db).next?.blockers).toEqual([
      "Нужна выручка 10000 р, сейчас 0 р",
    ]);
    expect(() => expand(db)).toThrow("Нужна выручка");
  });

  it("ларёк становится магазином", () => {
    earn(4, 50); // выручка 4 × 2500 = 10 000, касса 5000 + 4 × 1000 = 9000

    expect(expand(db).stage).toBe("shop");
    expect(getState(db).cash).toBe(4_000);
    expect(getGameView(db).stores[0].stock).toHaveLength(8);
    expect(reconcile(db).ok).toBe(true);
  });

  it("магазин открывает вторую точку и становится сетью", () => {
    earn(4, 50);
    expand(db);
    earn(10, 100); // выручка +50 000 = 60 000, касса 4000 + 20 000 = 24 000

    expect(expand(db).stage).toBe("chain");
    expect(getState(db).cash).toBe(4_000);
    expect(listStock(db, 2)).toHaveLength(8);
    expect(reconcile(db).ok).toBe(true);
  });

  it("сброс возвращает игру к началу", () => {
    earn(1, 10);
    resetGame(db);

    expect(getState(db)).toMatchObject({ day: 1, stage: "stall", cash: 5_000 });
    expect(listOperations(db, {}, 10, 0).total).toBe(0);
  });
});

describe("отчёты и журнал", () => {
  beforeEach(() => {
    purchaseProduct(db, { ...WATER, qty: 20 }); // −600
    sellProduct(db, { ...WATER, qty: 5 }); // +250
    withdrawCash(db, 1_000);
  });

  it("результат не включает вывод владельцу", () => {
    const report = getReport(db, {});

    expect(report.total).toMatchObject({
      revenue: 250,
      purchases: 600,
      result: -350,
    });
    expect(report.withdrawn).toBe(1_000);
  });

  it("фильтрует операции и считает итоги по фильтру", () => {
    expect(listOperations(db, { type: "sale" }, 10, 0)).toMatchObject({
      total: 1,
      amount: 250,
      qty: -5,
    });
  });

  it("ищет по названию без учёта регистра", () => {
    expect(listOperations(db, { q: "ВОДА" }, 10, 0).total).toBe(2);
  });
});
