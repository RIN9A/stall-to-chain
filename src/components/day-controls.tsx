"use client";

import { useState } from "react";
import { api, type SimulationResult } from "@/lib/api";
import { num, rub } from "@/lib/format";
import { useGameMutation } from "@/lib/hooks";

function describe(r: SimulationResult) {
  const period =
    r.fromDay === r.toDay
      ? `День ${r.fromDay} закрыт`
      : `Симуляция дней ${r.fromDay}–${r.toDay}`;
  const text =
    `${period}: ${num(r.customers)} покупателей, продано ${num(r.sold)} шт., ` +
    `упущено ${num(r.lost)} шт., выручка ${rub(r.revenue)}, аренда ${rub(r.rent)}, автозаказов: ${r.autoOrders}`;
  return r.stopReason ? `${text}. Остановлено: ${r.stopReason}` : text;
}

export function DayControls({
  day,
  cash,
  rent,
  hasAutomation,
}: {
  day: number;
  cash: number;
  rent: number;
  hasAutomation: boolean;
}) {
  const [count, setCount] = useState(7);
  const runDays = useGameMutation(api.runDays, describe);
  const affordable = Math.floor(cash / rent);

  return (
    <section className="card space-y-3">
      <h2 className="font-semibold">Время</h2>
      <button
        className="btn w-full bg-amber-500 py-3 text-base text-white hover:bg-amber-600"
        disabled={runDays.isPending}
        onClick={() => runDays.mutate(1)}
      >
        {runDays.isPending ? "Идёт день..." : `Закрыть день ${day}`}
      </button>
      <p className="text-xs text-stone-500">
        Списывается аренда, приходят покупатели, срабатывает автоматизация,
        обновляется прогноз спроса.
      </p>

      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          runDays.mutate(count);
        }}
      >
        <input
          type="number"
          min={1}
          max={60}
          value={count}
          onChange={(event) => setCount(Number(event.target.value))}
          className="field w-20"
          aria-label="Сколько дней симулировать"
        />
        <button
          className="btn flex-1 border border-amber-500 text-amber-700 hover:bg-amber-50"
          disabled={runDays.isPending}
        >
          Симулировать {count} дн.
        </button>
      </form>
      {!hasAutomation && (
        <p className="text-xs text-amber-700">
          Автозакупка откроется в магазине. В симуляции товар сам не докупается:
          когда склад опустеет, покупатели будут уходить, а аренда будет
          списываться.
        </p>
      )}
      {count > affordable && (
        <p className="text-xs text-red-600">
          Денег на аренду хватит на {affordable} дн. Симуляция остановится
          раньше.
        </p>
      )}
    </section>
  );
}
