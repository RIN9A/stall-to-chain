import type { GameView } from "@/lib/api";
import { plural, rub } from "@/lib/format";

export function KpiBar({ game }: { game: GameView }) {
  const items = [
    {
      label: "Этап",
      value: game.stageTitle,
      hint: `${game.stores.length} ${plural(game.stores.length, ['точка', 'точки', 'точек'])} · аренда ${rub(game.rentPerDay)}/день`,
    },
    { label: "День", value: String(game.day), hint: "текущий игровой день" },
    {
      label: "Касса бизнеса",
      value: rub(game.cash),
      hint:
        game.cash < 0
          ? "в минусе: закупки недоступны"
          : "деньги на закупки и расширение",
      danger: game.cash < 0,
    },
    {
      label: "Кошелёк владельца",
      value: rub(game.ownerCash),
      hint: "отдельно от кассы",
    },
    {
      label: "Выручка за всё время",
      value: rub(game.progress.revenue),
      hint: "условие роста бизнеса",
    },
  ];

  return (
    <header className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => (
        <div key={item.label} className="card py-3">
          <p className="text-xs uppercase tracking-wide text-stone-500">
            {item.label}
          </p>
          <p
            className={`text-xl font-bold ${item.danger ? "text-red-600" : ""}`}
          >
            {item.value}
          </p>
          <p className="text-xs text-stone-500">{item.hint}</p>
        </div>
      ))}
    </header>
  );
}
