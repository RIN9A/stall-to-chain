import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type DB } from "../db/client";
import { getState } from "../db/repo";
import { START_CASH } from "../domain/stages";
import { purchaseProduct, sellProduct, withdrawCash } from "./operations";

const WATER = { storeId: 1, productId: 1 }; // Вода: закупка 30 ₽, продажа 50 ₽

let db: DB;

beforeEach(() => {
  db = createDb(":memory:");
});

describe("операции", () => {
  it("поставка и продажа меняют склад и кассу", () => {
    purchaseProduct(db, { ...WATER, qty: 20 });
    const sale = sellProduct(db, { ...WATER, qty: 5 });

    expect(sale).toMatchObject({
      stockAfter: 15,
      cashAfter: START_CASH - 600 + 250,
    });
  });

  it("при ошибке ничего не меняется", () => {
    expect(() => purchaseProduct(db, { ...WATER, qty: 1000 })).toThrow();

    expect(getState(db).cash).toBe(START_CASH);
    expect(db.prepare("SELECT count(*) AS n FROM operations").get()).toEqual({
      n: 0,
    });
  });

  it("товар следующего этапа нельзя закупить", () => {
    expect(() =>
      purchaseProduct(db, { storeId: 1, productId: 5, qty: 1 }),
    ).toThrow("следующем этапе");
  });

  it("итоги сходятся с операциями", () => {
    purchaseProduct(db, { ...WATER, qty: 30 });
    sellProduct(db, { ...WATER, qty: 12 });
    withdrawCash(db, 1000);

    const totals = db
      .prepare(
        `SELECT sum(amount) AS cashDelta,
                -sum(CASE WHEN type = 'withdrawal' THEN amount ELSE 0 END) AS withdrawn,
                sum(qty) AS stockDelta
         FROM operations`,
      )
      .get() as { cashDelta: number; withdrawn: number; stockDelta: number };
    const stock = db
      .prepare("SELECT qty FROM stock WHERE store_id = 1 AND product_id = 1")
      .get() as { qty: number };
    const state = getState(db);

    expect(state.cash).toBe(START_CASH + totals.cashDelta);
    expect(state.ownerCash).toBe(totals.withdrawn);
    expect(stock.qty).toBe(totals.stockDelta);
  });
});
