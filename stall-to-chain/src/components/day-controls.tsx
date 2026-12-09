'use client';

import { useState } from 'react';
import { api, type SimulationResult } from '@/lib/api';
import { num, rub } from '@/lib/format';
import { useGameMutation } from '@/lib/hooks';

function describe(r: SimulationResult) {
  const period = r.fromDay === r.toDay ? `День ${r.fromDay} закрыт` : `Симуляция дней ${r.fromDay}–${r.toDay}`;
  return (
    `${period}: ${num(r.customers)} покупателей, продано ${num(r.sold)} шт., ` +
    `упущено ${num(r.lost)} шт., выручка ${rub(r.revenue)}, аренда ${rub(r.rent)}, автозаказов: ${r.autoOrders}`
  );
}

export function DayControls({ day }: { day: number }) {
  const [count, setCount] = useState(7);
  const runDays = useGameMutation(api.runDays, describe);

  return (
    <section className="card space-y-3">
      <h2 className="font-semibold">Время</h2>
      <button
        className="btn w-full bg-amber-500 py-3 text-base text-white hover:bg-amber-600"
        disabled={runDays.isPending}
        onClick={() => runDays.mutate(1)}
      >
        {runDays.isPending ? 'Идёт день...' : `Закрыть день ${day}`}
      </button>
      <p className="text-xs text-stone-500">
        Списывается аренда, приходят покупатели, срабатывает автоматизация, обновляется прогноз спроса.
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
        <button className="btn flex-1 border border-amber-500 text-amber-700 hover:bg-amber-50" disabled={runDays.isPending}>
          Симулировать {count} дн.
        </button>
      </form>
    </section>
  );
}