import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type DB } from "@/server/db/client";
import { getState } from "@/server/db/repo";
import { seededRandom } from "@/server/domain/random";
import { START_CASH, STAGES } from "@/server/domain/stages";
import { runDay, simulateDays } from "./day";
import { purchaseProduct } from "./operations";
import { reconcile } from "./reports";

let db: DB;

beforeEach(() => {
  db = createDb(":memory:");
});

describe("игровой день", () => {
  it("с пустым складом: аренда списана, весь спрос упущен", () => {
    const { stores } = runDay(db, seededRandom(1));

    expect(stores[0].sold).toBe(0);
    expect(stores[0].lost).toBeGreaterThan(0);
    expect(stores[0].leftEmpty).toBe(stores[0].customers);
    expect(getState(db)).toMatchObject({
      day: 2,
      cash: START_CASH - STAGES.stall.rentPerDay,
    });
  });

  it("продаёт товар со склада и не уходит в минус по остаткам", () => {
    for (const productId of [1, 2, 3, 4])
      purchaseProduct(db, { storeId: 1, productId, qty: 10 });
    const [store] = runDay(db, seededRandom(2)).stores;

    expect(store.sold).toBeGreaterThan(0);
    expect(store.served + store.partial + store.leftEmpty).toBe(
      store.customers,
    );
    const negative = db
      .prepare("SELECT count(*) AS n FROM stock WHERE qty < 0")
      .get();
    expect(negative).toEqual({ n: 0 });
  });

  it("после 10 дней итоги сходятся с операциями", () => {
    for (const productId of [1, 2, 3, 4])
      purchaseProduct(db, { storeId: 1, productId, qty: 30 });
    const result = simulateDays(db, 10, seededRandom(3));

    expect(result).toMatchObject({ fromDay: 1, toDay: 10 });
    expect(getState(db).day).toBe(11);
    expect(reconcile(db).ok).toBe(true);
  });

  it("одинаковый seed даёт одинаковый результат", () => {
    const a = simulateDays(createDb(":memory:"), 5, seededRandom(42));
    const b = simulateDays(createDb(":memory:"), 5, seededRandom(42));

    expect(a.lost).toBe(b.lost);
  });
});
