import type { DB } from './client';
import type { Stage } from '@/server/domain/stages';

export type GameState = { day: number; stage: Stage; cash: number; ownerCash: number };

export type StockItem = {
  storeId: number;
  productId: number;
  name: string;
  buyPrice: number;
  sellPrice: number;
  unlockStage: Stage;
  qty: number;
};

export type OperationType = 'purchase' | 'sale' | 'rent' | 'expansion' | 'withdrawal';
export type OperationSource = 'manual' | 'auto' | 'simulation';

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
         p.unlock_stage AS unlockStage, s.qty
  FROM stock s JOIN products p ON p.id = s.product_id`;

export function getState(db: DB): GameState {
  return db
    .prepare<[], GameState>('SELECT day, stage, cash, owner_cash AS ownerCash FROM game_state WHERE id = 1')
    .get()!;
}

export function listStores(db: DB) {
  return db
    .prepare<[], { id: number; name: string; openedDay: number }>(
      'SELECT id, name, opened_day AS openedDay FROM stores ORDER BY id',
    )
    .all();
}

export function listStock(db: DB, storeId: number) {
  return db.prepare<[number], StockItem>(`${stockSelect} WHERE s.store_id = ? ORDER BY p.id`).all(storeId);
}

export function getStockItem(db: DB, storeId: number, productId: number) {
  return db
    .prepare<[number, number], StockItem>(`${stockSelect} WHERE s.store_id = ? AND s.product_id = ?`)
    .get(storeId, productId);
}

export function updateCash(db: DB, cashDelta: number, ownerDelta = 0) {
  db.prepare('UPDATE game_state SET cash = cash + ?, owner_cash = owner_cash + ? WHERE id = 1').run(cashDelta, ownerDelta);
}

export function updateStock(db: DB, storeId: number, productId: number, delta: number) {
  db.prepare('UPDATE stock SET qty = qty + ? WHERE store_id = ? AND product_id = ?').run(delta, storeId, productId);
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