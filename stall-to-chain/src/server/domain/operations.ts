import { DomainError } from "./errors";
import { Stage, STAGE_ORDER } from "./stages";

export type Change = { cashDelta: number; stockDelta: number };

function assertPositiveInt(value: number, label: string) {
  if (!Number.isInteger(value) || value <= 0) {
    throw new DomainError(`${label}: нужно целое число больше 0`);
  }
}

export function isUnlocked(unlockStage: Stage, current: Stage) {
  return STAGE_ORDER.indexOf(unlockStage) <= STAGE_ORDER.indexOf(current);
}

export function purchase(p: {
  qty: number;
  buyPrice: number;
  stock: number;
  cash: number;
  maxStock: number;
}): Change {
  assertPositiveInt(p.qty, "Количество");
  const cost = p.qty * p.buyPrice;

  if (p.cash < 0) throw new DomainError("Касса в минусе: закупки недоступны");
  if (cost > p.cash)
    throw new DomainError(
      `Не хватает денег: нужно ${cost} р, в кассе ${p.cash} р`,
    );
  if (p.stock + p.qty > p.maxStock) {
    throw new DomainError(
      `На складе есть место только для ${p.maxStock - p.stock} шт`,
    );
  }

  return { cashDelta: -cost, stockDelta: p.qty };
}

export function sell(p: {
  qty: number;
  sellPrice: number;
  stock: number;
}): Change {
  assertPositiveInt(p.qty, "Количество");

  if (p.stock === 0) throw new DomainError("Товара нет в наличии");
  if (p.qty > p.stock) throw new DomainError(`В наличии только ${p.stock} шт`);
  return { cashDelta: p.qty * p.sellPrice, stockDelta: -p.qty };
}

export function withdraw(p: { amount: number; cash: number }): Change {
  assertPositiveInt(p.amount, "Сумма");

  if (p.amount > p.cash)
    throw new DomainError(`В кассе только ${Math.max(p.cash, 0)} р`);
  return { cashDelta: -p.amount, stockDelta: 0 };
}
