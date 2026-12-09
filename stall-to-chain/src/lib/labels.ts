import type { AutomationEvent, OperationFilters } from "./api";

type OperationType = NonNullable<OperationFilters["type"]>;
type Source = NonNullable<OperationFilters["source"]>;

export const OPERATION_TYPES: Record<
  OperationType,
  { label: string; tone: string }
> = {
  purchase: { label: "Закупка", tone: "bg-sky-100 text-sky-800" },
  sale: { label: "Продажа", tone: "bg-emerald-100 text-emerald-800" },
  rent: { label: "Аренда", tone: "bg-stone-200 text-stone-700" },
  expansion: { label: "Расширение", tone: "bg-violet-100 text-violet-800" },
  withdrawal: { label: "Вывод владельцу", tone: "bg-amber-100 text-amber-800" },
};

export const SOURCES: Record<Source, string> = {
  manual: "Игрок",
  auto: "Автоматизация",
  simulation: "Игровой день",
};

export const AUTOMATION_STATUSES: Record<
  AutomationEvent["status"],
  { label: string; tone: string }
> = {
  ordered: { label: "Заказано", tone: "bg-emerald-100 text-emerald-800" },
  no_money: { label: "Не хватило денег", tone: "bg-red-100 text-red-800" },
  no_space: { label: "Склад полон", tone: "bg-amber-100 text-amber-800" },
};
