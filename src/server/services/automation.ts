import type { DB } from "@/server/db/client";
import * as repo from "@/server/db/repo";
import {
  assertCanAutomate,
  decideOrder,
  type RuleInput,
} from "@/server/domain/automation";
import { DomainError } from "@/server/domain/errors";
import { isUnlocked } from "@/server/domain/operations";
import { STAGES } from "@/server/domain/stages";
import { purchaseProduct } from "./operations";

export function createRule(db: DB, input: RuleInput) {
  return db.transaction(() => {
    const { stage } = repo.getState(db);
    assertCanAutomate(stage);

    const item = repo.getStockItem(db, input.storeId, input.productId);
    if (!item) throw new DomainError("Магазин или товар не найден");
    if (!isUnlocked(item.unlockStage, stage))
      throw new DomainError(`«${item.name}» откроется на следующем этапе`);

    const id = repo.insertRule(db, input);
    return repo.listRules(db).find((rule) => rule.id === id)!;
  })();
}

// Правила не удаляем, только выключаем: журнал срабатываний должен сохраниться
export function setRuleEnabled(db: DB, id: number, enabled: boolean) {
  if (repo.setRuleEnabled(db, id, enabled) === 0)
    throw new DomainError("Правило не найдено");
  return repo.listRules(db).find((rule) => rule.id === id)!;
}

function tryOrder(db: DB, rule: repo.Rule, stock: number, qty: number) {
  const reason = `Остаток ${stock} < ${rule.threshold}`;
  try {
    const op = purchaseProduct(db, {
      storeId: rule.storeId,
      productId: rule.productId,
      qty,
      source: "auto",
      ruleId: rule.id,
    });
    return {
      status: "ordered" as const,
      operationId: op.operationId,
      message: `${reason}: заказано ${qty} шт. за ${-op.cashDelta} р, остаток стал ${op.stockAfter}`,
    };
  } catch (error) {
    if (!(error instanceof DomainError)) throw error;
    return {
      status: "no_money" as const,
      operationId: null,
      message: `${reason}, но заказ ${qty} шт. не прошёл: ${error.message}`,
    };
  }
}

export function runAutomation(db: DB) {
  const { day, stage } = repo.getState(db);
  if (!isUnlocked("shop", stage)) return [];
  const { maxStock } = STAGES[stage];

  return repo.listRules(db, true).flatMap((rule) => {
    const item = repo.getStockItem(db, rule.storeId, rule.productId)!;
    const decision = decideOrder(rule, item.qty, item.forecast, maxStock);
    if (decision.kind === "skip") return [];

    const event =
      decision.kind === "no_space"
        ? {
            status: "no_space" as const,
            operationId: null,
            message: `Склад «${item.name}» заполнен`,
          }
        : tryOrder(db, rule, item.qty, decision.qty);

    repo.insertAutomationEvent(db, { day, ruleId: rule.id, ...event });
    return [
      {
        ruleId: rule.id,
        storeId: rule.storeId,
        productName: rule.productName,
        ...event,
      },
    ];
  });
}
