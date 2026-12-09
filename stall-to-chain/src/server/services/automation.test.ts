import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type DB } from "@/server/db/client";
import * as repo from "@/server/db/repo";
import { seededRandom } from "@/server/domain/random";
import { FORECAST_START } from "@/server/domain/stages";
import { getAdaptation, resetAdaptation } from "./adaptation";
import { createRule, setRuleEnabled } from "./automation";
import { runDay } from "./day";

const WATER = { storeId: 1, productId: 1 };
let db: DB;

// Переход на этап сделаем в следующем шаге, пока ставим этап напрямую
const becomeShop = () =>
  db.prepare("UPDATE game_state SET stage = 'shop'").run();
const purchases = () =>
  db
    .prepare(
      "SELECT source, rule_id AS ruleId, qty FROM operations WHERE type = 'purchase'",
    )
    .all();

beforeEach(() => {
  db = createDb(":memory:");
});

describe("автоматизация", () => {
  it("на этапе ларька недоступна", () => {
    expect(() =>
      createRule(db, { mode: "fixed", ...WATER, threshold: 5, qty: 20 }),
    ).toThrow("Магазин");
  });

  it("заказывает товар при низком остатке и пишет журнал", () => {
    becomeShop();
    const rule = createRule(db, {
      mode: "fixed",
      ...WATER,
      threshold: 5,
      qty: 20,
    });
    const { automation } = runDay(db, seededRandom(1));

    expect(automation).toEqual([
      expect.objectContaining({ ruleId: rule.id, status: "ordered" }),
    ]);
    expect(purchases()).toEqual([{ source: "auto", ruleId: rule.id, qty: 20 }]);
    expect(repo.listAutomationEvents(db)[0].message).toContain(
      "заказано 20 шт.",
    );
  });

  it("при нехватке денег пропускает заказ и объясняет причину", () => {
    becomeShop();
    createRule(db, { mode: "fixed", ...WATER, threshold: 5, qty: 20 });
    db.prepare("UPDATE game_state SET cash = 1000").run(); // после аренды 1000 р касса станет 0

    const { automation } = runDay(db, seededRandom(1));

    expect(automation[0]).toMatchObject({
      status: "no_money",
      operationId: null,
    });
    expect(automation[0].message).toContain("Не хватает денег");
    expect(purchases()).toEqual([]);
  });

  it("по прогнозу заказывает запас на N дней", () => {
    becomeShop();
    createRule(db, { mode: "forecast", ...WATER, threshold: 5, coverDays: 3 });
    runDay(db, seededRandom(1));

    // прогноз 5 × 3 дня − остаток 0 = 15
    expect(purchases()).toEqual([expect.objectContaining({ qty: 15 })]);
  });

  it("выключенное правило не срабатывает", () => {
    becomeShop();
    const rule = createRule(db, {
      mode: "fixed",
      ...WATER,
      threshold: 5,
      qty: 20,
    });
    setRuleEnabled(db, rule.id, false);
    runDay(db, seededRandom(1));

    expect(purchases()).toEqual([]);
  });
});

describe("адаптация", () => {
  it("прогноз меняется по спросу, сброс не трогает операции", () => {
    runDay(db, seededRandom(1));
    const [last] = getAdaptation(db).log;
    expect(last.newValue).toBeCloseTo(
      0.7 * last.oldValue + 0.3 * last.demand,
      2,
    );

    const operationsBefore = db
      .prepare("SELECT count(*) AS n FROM operations")
      .get();
    const after = resetAdaptation(db);

    expect(after.forecasts.every((f) => f.value === FORECAST_START)).toBe(true);
    expect(after.log).toEqual([]);
    expect(db.prepare("SELECT count(*) AS n FROM operations").get()).toEqual(
      operationsBefore,
    );
  });
});
