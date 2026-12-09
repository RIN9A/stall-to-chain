import { describe, expect, it } from "vitest";
import { createDb } from "./client";
import { seed } from "./seed";
import { CATALOG } from "../domain/catalog";

describe("createDb", () => {
  it("создаёт начальное состояние игры", () => {
    const db = createDb(":memory:");

    expect(
      db.prepare("SELECT day, stage, cash, owner_cash FROM game_state").get(),
    ).toEqual({ day: 1, stage: "stall", cash: 5000, owner_cash: 0 });
    expect(db.prepare("SELECT count(*) AS n FROM stores").get()).toEqual({
      n: 1,
    });
    expect(db.prepare("SELECT sum(qty) AS total FROM stock").get()).toEqual({
      total: 0,
    });
  });

  it("не дублирует данные при повторном запуске seed", () => {
    const db = createDb(":memory:");
    seed(db);

    expect(db.prepare("SELECT count(*) AS n FROM products").get()).toEqual({
      n: CATALOG.length,
    });
  });

  it("не даёт записать отрицательный остаток", () => {
    const db = createDb(":memory:");

    expect(() => db.prepare("UPDATE stock SET qty = -1").run()).toThrow();
  });
});
