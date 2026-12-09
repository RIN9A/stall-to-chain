import * as repo from "@/server/db/repo";
import { DB } from "../db/client";
import { Stage, STAGES } from "../domain/stages";
import { DomainError } from "../domain/errors";
import {
  Change,
  isUnlocked,
  purchase,
  sell,
  withdraw,
} from "../domain/operations";

export type ProductAction = {
  storeId: number;
  productId: number;
  qty: number;
  source?: repo.OperationSource;
  ruleId?: number;
};

function findItem(db: DB, storeId: number, productId: number, stage: Stage) {
  const item = repo.getStockItem(db, storeId, productId);
  if (!item) throw new DomainError("Магазин или товар не найден");

  if (!isUnlocked(item.unlockStage, stage))
    throw new DomainError(`«${item.name}» откроется на следующем этапе`);
  return item;
}

function applyChange(
  db: DB,
  state: repo.GameState,
  item: repo.StockItem,
  type: repo.OperationType,
  unitPrice: number,
  change: Change,
  input: ProductAction,
) {
  const stockAfter = item.qty + change.stockDelta;
  const cashAfter = state.cash + change.cashDelta;
  repo.updateStock(db, item.storeId, item.productId, change.stockDelta);
  repo.updateCash(db, change.cashDelta);
  const operationId = repo.insertOperation(db, {
    day: state.day,
    type,
    storeId: item.storeId,
    productId: item.productId,
    qty: change.stockDelta,
    unitPrice,
    amount: change.cashDelta,
    stockAfter,
    cashAfter,
    source: input.source ?? "manual",
    ruleId: input.ruleId,
  });

  return { operationId, ...change, stockAfter, cashAfter };
}

export function purchaseProduct(db: DB, input: ProductAction) {
  return db.transaction(() => {
    const state = repo.getState(db);
    const item = findItem(db, input.storeId, input.productId, state.stage);
    const change = purchase({
      qty: input.qty,
      buyPrice: item.buyPrice,
      stock: item.qty,
      cash: state.cash,
      maxStock: STAGES[state.stage].maxStock,
    });
    return applyChange(
      db,
      state,
      item,
      "purchase",
      item.buyPrice,
      change,
      input,
    );
  })();
}

export function sellProduct(db: DB, input: ProductAction) {
  return db.transaction(() => {
    const state = repo.getState(db);
    const item = findItem(db, input.storeId, input.productId, state.stage);
    const change = sell({
      qty: input.qty,
      sellPrice: item.sellPrice,
      stock: item.qty,
    });
    return applyChange(db, state, item, "sale", item.sellPrice, change, input);
  })();
}

export function withdrawCash(db: DB, amount: number) {
  return db.transaction(() => {
    const state = repo.getState(db);
    const change = withdraw({ amount, cash: state.cash });
    const cashAfter = state.cash + change.cashDelta;

    repo.updateCash(db, change.cashDelta, amount);
    const operationId = repo.insertOperation(db, {
      day: state.day,
      type: "withdrawal",
      storeId: null,
      productId: null,
      qty: 0,
      unitPrice: 0,
      amount: change.cashDelta,
      stockAfter: null,
      cashAfter,
      source: "manual",
    });

    return { operationId, cashAfter, ownerCash: state.ownerCash + amount };
  })();
}
