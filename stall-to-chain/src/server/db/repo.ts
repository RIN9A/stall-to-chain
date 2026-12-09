import type { DB } from "./client";
import type { RuleInput } from '@/server/domain/automation';
import { FORECAST_START, type Stage } from '@/server/domain/stages';


export type GameState = {
  day: number;
  stage: Stage;
  cash: number;
  ownerCash: number;
};

export type StockItem = {
  storeId: number;
  productId: number;
  name: string;
  buyPrice: number;
  sellPrice: number;
  unlockStage: Stage;
  qty: number;
  popularity: number;
  forecast: number;
};

export type OperationType =
  | "purchase"
  | "sale"
  | "rent"
  | "expansion"
  | "withdrawal";
export type OperationSource = "manual" | "auto" | "simulation";

export type NewOperation = {
  day: number;
  type: OperationType;
  storeId: number | null;
  productId: number | null;
  qty: number;
  unitPrice: number;
  amount: number;
  stockAfter: number | null;
  cashAfter: number;
  source: OperationSource;
  ruleId?: number | null;
};

const stockSelect = `
  SELECT s.store_id AS storeId, p.id AS productId, p.name,
         p.buy_price AS buyPrice, p.sell_price AS sellPrice,
         p.popularity, p.unlock_stage AS unlockStage, s.qty,
         coalesce(f.value, 0) AS forecast
  FROM stock s
  JOIN products p ON p.id = s.product_id
  LEFT JOIN forecasts f ON f.store_id = s.store_id AND f.product_id = s.product_id`;

export function getState(db: DB): GameState {
  return db
    .prepare<
      [],
      GameState
    >("SELECT day, stage, cash, owner_cash AS ownerCash FROM game_state WHERE id = 1")
    .get()!;
}

export function listStores(db: DB) {
  return db
    .prepare<
      [],
      { id: number; name: string; openedDay: number }
    >("SELECT id, name, opened_day AS openedDay FROM stores ORDER BY id")
    .all();
}

export function listStock(db: DB, storeId: number) {
  return db
    .prepare<
      [number],
      StockItem
    >(`${stockSelect} WHERE s.store_id = ? ORDER BY p.id`)
    .all(storeId);
}

export function getStockItem(db: DB, storeId: number, productId: number) {
  return db
    .prepare<
      [number, number],
      StockItem
    >(`${stockSelect} WHERE s.store_id = ? AND s.product_id = ?`)
    .get(storeId, productId);
}

export function updateCash(db: DB, cashDelta: number, ownerDelta = 0) {
  db.prepare(
    "UPDATE game_state SET cash = cash + ?, owner_cash = owner_cash + ? WHERE id = 1",
  ).run(cashDelta, ownerDelta);
}

export function updateStock(
  db: DB,
  storeId: number,
  productId: number,
  delta: number,
) {
  db.prepare(
    "UPDATE stock SET qty = qty + ? WHERE store_id = ? AND product_id = ?",
  ).run(delta, storeId, productId);
}

export function insertOperation(db: DB, op: NewOperation): number {
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO operations
         (day, type, store_id, product_id, qty, unit_price, amount, stock_after, cash_after, source, rule_id)
       VALUES
         (@day, @type, @storeId, @productId, @qty, @unitPrice, @amount, @stockAfter, @cashAfter, @source, @ruleId)`,
    )
    .run({ ...op, ruleId: op.ruleId ?? null });
  return Number(lastInsertRowid);
}

export function insertDemand(
  db: DB,
  row: {
    day: number;
    storeId: number;
    productId: number;
    demand: number;
    sold: number;
  },
) {
  db.prepare(
    `INSERT INTO demand_log (day, store_id, product_id, demand, sold)
     VALUES (@day, @storeId, @productId, @demand, @sold)`,
  ).run(row);
}

export function incrementDay(db: DB) {
  db.prepare("UPDATE game_state SET day = day + 1 WHERE id = 1").run();
}

export function sumOperations(db: DB) {
  return db
    .prepare<[], { cashDelta: number; withdrawn: number }>(
      `SELECT coalesce(sum(amount), 0) AS cashDelta,
              coalesce(-sum(CASE WHEN type = 'withdrawal' THEN amount END), 0) AS withdrawn
       FROM operations`,
    )
    .get()!;
}

// Остаток на складе и остаток, пересчитанный из операций
export function stockVsOperations(db: DB) {
  return db
    .prepare<
      [],
      {
        storeId: number;
        productId: number;
        name: string;
        actual: number;
        expected: number;
      }
    >(
      `SELECT s.store_id AS storeId, s.product_id AS productId, p.name,
              s.qty AS actual, coalesce(sum(o.qty), 0) AS expected
       FROM stock s
       JOIN products p ON p.id = s.product_id
       LEFT JOIN operations o ON o.store_id = s.store_id AND o.product_id = s.product_id
       GROUP BY s.store_id, s.product_id
       ORDER BY s.store_id, s.product_id`,
    )
    .all();
}

// ---------- Автоматизация ----------

export type Rule = {
  id: number;
  storeId: number;
  productId: number;
  productName: string;
  threshold: number;
  mode: 'fixed' | 'forecast';
  qty: number | null;
  coverDays: number | null;
  enabled: boolean;
};

export type AutomationStatus = 'ordered' | 'no_money' | 'no_space';

export function listRules(db: DB, onlyEnabled = false): Rule[] {
  const rows = db
    .prepare<[], Omit<Rule, 'enabled'> & { enabled: number }>(
      `SELECT r.id, r.store_id AS storeId, r.product_id AS productId, p.name AS productName,
              r.threshold, r.mode, r.qty, r.cover_days AS coverDays, r.enabled
       FROM automation_rules r JOIN products p ON p.id = r.product_id
       ${onlyEnabled ? 'WHERE r.enabled = 1' : ''}
       ORDER BY r.id`,
    )
    .all();
  return rows.map((row) => ({ ...row, enabled: row.enabled === 1 }));
}

export function insertRule(db: DB, rule: RuleInput): number {
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO automation_rules (store_id, product_id, threshold, mode, qty, cover_days)
       VALUES (@storeId, @productId, @threshold, @mode, @qty, @coverDays)`,
    )
    .run({
      storeId: rule.storeId,
      productId: rule.productId,
      threshold: rule.threshold,
      mode: rule.mode,
      qty: rule.mode === 'fixed' ? rule.qty : null,
      coverDays: rule.mode === 'forecast' ? rule.coverDays : null,
    });
  return Number(lastInsertRowid);
}

export function setRuleEnabled(db: DB, id: number, enabled: boolean) {
  return db.prepare('UPDATE automation_rules SET enabled = ? WHERE id = ?').run(enabled ? 1 : 0, id).changes;
}

export function insertAutomationEvent(
  db: DB,
  event: { day: number; ruleId: number; status: AutomationStatus; operationId: number | null; message: string },
) {
  db.prepare(
    `INSERT INTO automation_events (day, rule_id, status, operation_id, message)
     VALUES (@day, @ruleId, @status, @operationId, @message)`,
  ).run(event);
}

export function listAutomationEvents(db: DB, limit = 50) {
  return db
    .prepare<[number], {
      id: number; day: number; ruleId: number; storeId: number; productName: string;
      status: AutomationStatus; operationId: number | null; message: string;
    }>(
      `SELECT e.id, e.day, e.rule_id AS ruleId, r.store_id AS storeId, p.name AS productName,
              e.status, e.operation_id AS operationId, e.message
       FROM automation_events e
       JOIN automation_rules r ON r.id = e.rule_id
       JOIN products p ON p.id = r.product_id
       ORDER BY e.id DESC LIMIT ?`,
    )
    .all(limit);
}

// ---------- Адаптация ----------

export function listDemandForDay(db: DB, day: number) {
  return db
    .prepare<[number], { storeId: number; productId: number; demand: number; forecast: number }>(
      `SELECT d.store_id AS storeId, d.product_id AS productId, d.demand, f.value AS forecast
       FROM demand_log d
       JOIN forecasts f ON f.store_id = d.store_id AND f.product_id = d.product_id
       WHERE d.day = ?`,
    )
    .all(day);
}

export function setForecast(db: DB, storeId: number, productId: number, value: number) {
  db.prepare('UPDATE forecasts SET value = ? WHERE store_id = ? AND product_id = ?').run(value, storeId, productId);
}

export function insertForecastLog(
  db: DB,
  row: { day: number; storeId: number; productId: number; demand: number; oldValue: number; newValue: number },
) {
  db.prepare(
    `INSERT INTO forecast_log (day, store_id, product_id, demand, old_value, new_value)
     VALUES (@day, @storeId, @productId, @demand, @oldValue, @newValue)`,
  ).run(row);
}

export function listForecasts(db: DB) {
  return db
    .prepare<[], { storeId: number; productId: number; name: string; unlockStage: Stage; value: number }>(
      `SELECT f.store_id AS storeId, f.product_id AS productId, p.name,
              p.unlock_stage AS unlockStage, f.value
       FROM forecasts f JOIN products p ON p.id = f.product_id
       ORDER BY f.store_id, f.product_id`,
    )
    .all();
}

export function listForecastLog(db: DB, limit = 100) {
  return db
    .prepare<[number], {
      id: number; day: number; storeId: number; productId: number; name: string;
      demand: number; oldValue: number; newValue: number;
    }>(
      `SELECT l.id, l.day, l.store_id AS storeId, l.product_id AS productId, p.name,
              l.demand, l.old_value AS oldValue, l.new_value AS newValue
       FROM forecast_log l JOIN products p ON p.id = l.product_id
       ORDER BY l.id DESC LIMIT ?`,
    )
    .all(limit);
}

export function resetForecasts(db: DB, value: number) {
  db.prepare('UPDATE forecasts SET value = ?').run(value);
  db.prepare('DELETE FROM forecast_log').run();
}

// ---------- Точки и этапы ----------

export function insertStore(db: DB, name: string, day: number): number {
  const { lastInsertRowid } = db.prepare('INSERT INTO stores (name, opened_day) VALUES (?, ?)').run(name, day);
  const storeId = Number(lastInsertRowid);
  db.prepare('INSERT INTO stock (store_id, product_id) SELECT ?, id FROM products').run(storeId);
  db.prepare('INSERT INTO forecasts (store_id, product_id, value) SELECT ?, id, ? FROM products').run(storeId, FORECAST_START);
  return storeId;
}

export function renameStore(db: DB, id: number, name: string) {
  db.prepare('UPDATE stores SET name = ? WHERE id = ?').run(name, id);
}

export function setStage(db: DB, stage: Stage) {
  db.prepare('UPDATE game_state SET stage = ? WHERE id = 1').run(stage);
}

export function totalRevenue(db: DB) {
  return db
    .prepare<[], { revenue: number }>("SELECT coalesce(sum(amount), 0) AS revenue FROM operations WHERE type = 'sale'")
    .get()!.revenue;
}

// ---------- Журнал операций ----------

export type OperationFilters = {
  storeId?: number;
  productId?: number;
  type?: OperationType;
  source?: OperationSource;
  q?: string;
  fromDay?: number;
  toDay?: number;
};

export type OperationRow = {
  id: number;
  day: number;
  type: OperationType;
  storeId: number | null;
  storeName: string | null;
  productId: number | null;
  productName: string | null;
  qty: number;
  unitPrice: number;
  amount: number;
  stockAfter: number | null;
  cashAfter: number;
  source: OperationSource;
  ruleId: number | null;
};

// Один WHERE на все фильтры: пустой фильтр (NULL) не ограничивает выборку
const operationsFrom = `
  FROM operations o
  LEFT JOIN products p ON p.id = o.product_id
  LEFT JOIN stores s ON s.id = o.store_id
  WHERE (@storeId IS NULL OR o.store_id = @storeId)
    AND (@productId IS NULL OR o.product_id = @productId)
    AND (@type IS NULL OR o.type = @type)
    AND (@source IS NULL OR o.source = @source)
    AND (@fromDay IS NULL OR o.day >= @fromDay)
    AND (@toDay IS NULL OR o.day <= @toDay)
    AND (@q IS NULL
         OR ru_lower(p.name) LIKE '%' || ru_lower(@q) || '%'
         OR ru_lower(s.name) LIKE '%' || ru_lower(@q) || '%')`;

export function listOperations(db: DB, filters: OperationFilters, limit: number, offset: number) {
  // better-sqlite3 требует все именованные параметры: undefined → null
  const params = {
    storeId: filters.storeId ?? null,
    productId: filters.productId ?? null,
    type: filters.type ?? null,
    source: filters.source ?? null,
    fromDay: filters.fromDay ?? null,
    toDay: filters.toDay ?? null,
    q: filters.q || null,
  };

  const items = db
    .prepare<typeof params & { limit: number; offset: number }, OperationRow>(
      `SELECT o.id, o.day, o.type, o.store_id AS storeId, s.name AS storeName,
              o.product_id AS productId, p.name AS productName, o.qty, o.unit_price AS unitPrice,
              o.amount, o.stock_after AS stockAfter, o.cash_after AS cashAfter, o.source, o.rule_id AS ruleId
       ${operationsFrom}
       ORDER BY o.id DESC
       LIMIT @limit OFFSET @offset`,
    )
    .all({ ...params, limit, offset });

  // Итоги по тем же фильтрам: их можно сверить с записями в таблице
  const summary = db
    .prepare<typeof params, { total: number; amount: number; qty: number }>(
      `SELECT count(*) AS total, coalesce(sum(o.amount), 0) AS amount, coalesce(sum(o.qty), 0) AS qty
       ${operationsFrom}`,
    )
    .get(params)!;

  return { items, ...summary };
}

// ---------- Отчёт за период ----------

export type DayRange = { fromDay: number; toDay: number };

export function sumByStore(db: DB, range: DayRange) {
  return db
    .prepare<DayRange, {
      storeId: number | null; storeName: string | null; revenue: number; purchases: number;
      rent: number; expansion: number; withdrawn: number; operations: number;
    }>(
      `SELECT o.store_id AS storeId, s.name AS storeName,
              coalesce(sum(CASE WHEN o.type = 'sale' THEN o.amount END), 0) AS revenue,
              coalesce(-sum(CASE WHEN o.type = 'purchase' THEN o.amount END), 0) AS purchases,
              coalesce(-sum(CASE WHEN o.type = 'rent' THEN o.amount END), 0) AS rent,
              coalesce(-sum(CASE WHEN o.type = 'expansion' THEN o.amount END), 0) AS expansion,
              coalesce(-sum(CASE WHEN o.type = 'withdrawal' THEN o.amount END), 0) AS withdrawn,
              count(*) AS operations
       FROM operations o LEFT JOIN stores s ON s.id = o.store_id
       WHERE o.day BETWEEN @fromDay AND @toDay
       GROUP BY o.store_id`,
    )
    .all(range);
}

export function demandByStore(db: DB, range: DayRange) {
  return db
    .prepare<DayRange, { storeId: number; demand: number; sold: number }>(
      `SELECT store_id AS storeId, sum(demand) AS demand, sum(sold) AS sold
       FROM demand_log WHERE day BETWEEN @fromDay AND @toDay
       GROUP BY store_id`,
    )
    .all(range);
}

// ---------- Итоги дня ----------

export type DayReport = {
  day: number;
  storeId: number;
  customers: number;
  served: number;
  partial: number;
  leftEmpty: number;
  sold: number;
  lost: number;
  revenue: number;
  rent: number;
};

export function insertDayReport(db: DB, report: DayReport) {
  db.prepare(
    `INSERT INTO day_reports (day, store_id, customers, served, partial, left_empty, sold, lost, revenue, rent)
     VALUES (@day, @storeId, @customers, @served, @partial, @leftEmpty, @sold, @lost, @revenue, @rent)`,
  ).run(report);
}

export function lastDayReports(db: DB) {
  return db
    .prepare<[], DayReport>(
      `SELECT day, store_id AS storeId, customers, served, partial, left_empty AS leftEmpty,
              sold, lost, revenue, rent
       FROM day_reports
       WHERE day = (SELECT max(day) FROM day_reports)`,
    )
    .all();
}
