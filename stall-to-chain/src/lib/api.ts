import {
  listOperations,
  listAutomationEvents,
  OperationFilters,
  Rule,
} from "@/server/db/repo";
import { RuleInput } from "@/server/domain/automation";
import { getAdaptation } from "@/server/services/adaptation";
import { simulateDays } from "@/server/services/day";
import { getGameView } from "@/server/services/game";
import { purchaseProduct, withdrawCash } from "@/server/services/operations";
import { getProgress } from "@/server/services/progression";
import { getReport, reconcile } from "@/server/services/reports";

export type GameView = ReturnType<typeof getGameView>;
export type StoreView = GameView["stores"][number];
export type StockView = StoreView["stock"][number];
export type Progress = ReturnType<typeof getProgress>;
export type OperationResult = ReturnType<typeof purchaseProduct>;
export type WithdrawResult = ReturnType<typeof withdrawCash>;
export type SimulationResult = ReturnType<typeof simulateDays>;
export type OperationsPage = ReturnType<typeof listOperations> & {
  page: number;
  pageSize: number;
};
export type Report = ReturnType<typeof getReport>;
export type Reconciliation = ReturnType<typeof reconcile>;
export type AutomationEvent = ReturnType<typeof listAutomationEvents>[number];
export type Adaptation = ReturnType<typeof getAdaptation>;
export type { OperationFilters, Rule, RuleInput };

export class ApiError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok)
    throw new ApiError(data?.error ?? `Ошибка сервера (${res.status})`);
  return data as T;
}

const post = <T>(path: string, body: unknown = {}) =>
  request<T>(path, { method: "POST", body: JSON.stringify(body) });

function toQuery(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  return search.toString();
}

type ProductAction = { storeId: number; productId: number; qty: number };

export const api = {
  state: () => request<GameView>("state"),
  purchase: (body: ProductAction) => post<OperationResult>("purchases", body),
  sale: (body: ProductAction) => post<OperationResult>("sales", body),
  withdraw: (amount: number) => post<WithdrawResult>("withdrawals", { amount }),
  runDays: (count: number) => post<SimulationResult>("days", { count }),
  expand: () => post<Progress>("expansion"),
  reset: () => post<GameView>("reset"),

  operations: (
    params: OperationFilters & { page?: number; pageSize?: number },
  ) => request<OperationsPage>(`operations?${toQuery(params)}`),
  report: (params: { fromDay?: number; toDay?: number }) =>
    request<Report>(`reports?${toQuery(params)}`),
  reconciliation: () => request<Reconciliation>("reconciliation"),

  rules: () => request<Rule[]>("rules"),
  createRule: (body: RuleInput) => post<Rule>("rules", body),
  toggleRule: (id: number, enabled: boolean) =>
    request<Rule>(`rules/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ enabled }),
    }),
  automationEvents: () => request<AutomationEvent[]>("automation/events"),

  adaptation: () => request<Adaptation>("adaptation"),
  resetAdaptation: () => post<Adaptation>("adaptation/reset"),
};
