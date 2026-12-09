import { DomainError } from "./errors";
import { isUnlocked } from "./operations";
import { type Stage } from "./stages";

export type RuleInput =
  | {
      mode: "fixed";
      storeId: number;
      productId: number;
      threshold: number;
      qty: number;
    }
  | {
      mode: "forecast";
      storeId: number;
      productId: number;
      threshold: number;
      coverDays: number;
    };

export type RuleParams = {
  enabled: boolean;
  threshold: number;
  mode: "fixed" | "forecast";
  qty: number | null;
  coverDays: number | null;
};

export type Decision =
  | { kind: "skip" }
  | { kind: "no_space" }
  | { kind: "order"; qty: number };

export function assertCanAutomate(stage: Stage) {
  if (!isUnlocked("shop", stage))
    throw new DomainError("Автоматизация откроется на этапе «Магазин»");
}

export function decideOrder(
  rule: RuleParams,
  stock: number,
  forecast: number,
  maxStock: number,
): Decision {
  if (!rule.enabled || stock >= rule.threshold) return { kind: "skip" };

  const wanted =
    rule.mode === "fixed"
      ? (rule.qty ?? 0)
      : Math.ceil(forecast * (rule.coverDays ?? 0)) - stock; // хватит на N дней по прогнозу

  if (wanted <= 0) return { kind: "skip" };

  const space = maxStock - stock;
  if (space <= 0) return { kind: "no_space" };

  return { kind: "order", qty: Math.min(wanted, space) };
}
