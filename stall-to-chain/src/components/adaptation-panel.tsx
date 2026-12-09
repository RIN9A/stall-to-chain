'use client';

import { useQuery } from '@tanstack/react-query';
import { api, type GameView } from '@/lib/api';
import { useGameMutation } from '@/lib/hooks';
import { Meter } from './meter';
import { Empty, ErrorText, Loading, rowClass, tableClass, theadClass } from './ui';

export function AdaptationPanel({ game }: { game: GameView }) {
  const { data, isPending, error } = useQuery({ queryKey: ['adaptation'], queryFn: api.adaptation });
  const reset = useGameMutation(
    api.resetAdaptation,
    (r) => `Адаптация сброшена: все прогнозы снова ${r.params.start} шт./день. Операции и статистика спроса не изменились.`,
  );

  if (isPending) return <Loading />;
  if (error) return <ErrorText error={error} />;

  const { start, alpha, max } = data.params;
  const unlocked = new Set(game.stores[0].stock.map((item) => item.productId));
  const storeName = new Map(game.stores.map((s) => [s.id, s.name]));
  const multiStore = game.stores.length > 1;
  const forecasts = data.forecasts.filter((f) => unlocked.has(f.productId));
  const scale = Math.max(start * 2, ...forecasts.map((f) => f.value));

  return (
    <div className="space-y-5">
      <section className="grid gap-2 text-sm sm:grid-cols-2">
        <Explain title="Сигнал">Спрос за день = продано + упущено (покупатель хотел, а товара не было).</Explain>
        <Explain title="Правило">
          Новый прогноз = {1 - alpha} × старый + {alpha} × спрос за день. Старт: {start} шт./день, пределы 0–{max}.
        </Explain>
        <Explain title="На что влияет">
          Размер заказа в правилах «по прогнозу» и подсказка закупки на карточке товара. Прошлые операции не меняются.
        </Explain>
        <Explain title="Где хранится">
          Таблицы <code>forecasts</code> и <code>forecast_log</code> в файле <code>data/game.db</code>.
        </Explain>
      </section>

      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">Текущий прогноз спроса</h3>
          <button
            className="btn border border-red-300 text-red-700 hover:bg-red-50"
            disabled={reset.isPending}
            onClick={() => {
              if (confirm(`Вернуть все прогнозы к ${start} шт./день?`)) reset.mutate();
            }}
          >
            Сбросить адаптацию
          </button>
        </div>
        <div className="overflow-x-auto rounded-xl border border-stone-200">
          <table className={`${tableClass} min-w-130`}>
            <thead className={theadClass}>
              <tr>{[...(multiStore ? ['Точка'] : []), 'Товар', 'Прогноз, шт./день', 'От начального', ''].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {forecasts.map((f) => {
                const diff = Math.round((f.value - start) * 100) / 100;
                return (
                  <tr key={`${f.storeId}-${f.productId}`} className={rowClass}>
                    {multiStore && <td>{storeName.get(f.storeId)}</td>}
                    <td>{f.name}</td>
                    <td className="font-semibold">{f.value.toFixed(2)}</td>
                    <td className={diff > 0 ? 'text-emerald-700' : diff < 0 ? 'text-red-600' : 'text-stone-400'}>
                      {diff === 0 ? 'без изменений' : `${diff > 0 ? '+' : ''}${diff}`}
                    </td>
                    <td className="w-40"><Meter value={f.value} max={scale} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="font-semibold">Какие данные изменили прогноз</h3>
        {data.log.length === 0 ? (
          <Empty>Изменений пока нет: закройте день, и прогноз пересчитается по спросу.</Empty>
        ) : (
          <div className="max-h-80 overflow-auto rounded-xl border border-stone-200">
            <table className={`${tableClass} min-w-[520px]`}>
              <thead className={theadClass}>
                <tr>{['День', ...(multiStore ? ['Точка'] : []), 'Товар', 'Спрос за день', 'Было → стало'].map((h) => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {data.log.map((row) => (
                  <tr key={row.id} className={rowClass}>
                    <td>{row.day}</td>
                    {multiStore && <td>{storeName.get(row.storeId)}</td>}
                    <td>{row.name}</td>
                    <td>{row.demand} шт.</td>
                    <td>
                      {row.oldValue.toFixed(2)} → <b>{row.newValue.toFixed(2)}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Explain({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-stone-50 px-3 py-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{title}</p>
      <p>{children}</p>
    </div>
  );
}