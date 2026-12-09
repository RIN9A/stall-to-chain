'use client';

import { useState } from 'react';
import { api, type StockView, type StoreView } from '@/lib/api';
import { rub } from '@/lib/format';
import { useGameMutation } from '@/lib/hooks';
import { Meter } from './meter';

const FORECAST_DAYS = 3;

function ProductCard({ storeId, item, maxStock }: { storeId: number; item: StockView; maxStock: number }) {
  const [qty, setQty] = useState(10);

  const purchase = useGameMutation(
    api.purchase,
    (r) => `Поставка: ${item.name} +${r.stockDelta} шт. за ${rub(-r.cashDelta)}. Остаток ${r.stockAfter}, касса ${rub(r.cashAfter)}`,
  );
  const sale = useGameMutation(
    api.sale,
    (r) => `Продажа: ${item.name} −${-r.stockDelta} шт. на ${rub(r.cashDelta)}. Остаток ${r.stockAfter}, касса ${rub(r.cashAfter)}`,
  );

  const fill = item.qty / maxStock;
  const tone = item.qty === 0 ? 'bg-red-400' : fill < 0.2 ? 'bg-amber-400' : 'bg-emerald-500';
  const suggested = Math.max(0, Math.min(Math.ceil(item.forecast * FORECAST_DAYS) - item.qty, maxStock - item.qty));

  return (
    <article className="card space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-semibold">{item.name}</h3>
        <span className={`text-sm ${item.qty === 0 ? 'font-semibold text-red-600' : 'text-stone-500'}`}>
          {item.qty === 0 ? 'нет в наличии' : `${item.qty} / ${maxStock} шт.`}
        </span>
      </div>
      <Meter value={item.qty} max={maxStock} tone={tone} />

      <dl className="grid grid-cols-3 gap-2 text-xs">
        <div><dt className="text-stone-500">Закупка</dt><dd className="font-medium">{rub(item.buyPrice)}</dd></div>
        <div><dt className="text-stone-500">Продажа</dt><dd className="font-medium">{rub(item.sellPrice)}</dd></div>
        <div><dt className="text-stone-500">Прогноз</dt><dd className="font-medium">{item.forecast.toFixed(1)}/день</dd></div>
      </dl>

      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          purchase.mutate({ storeId, productId: item.productId, qty });
        }}
      >
        <input
          type="number"
          min={1}
          value={qty}
          onChange={(event) => setQty(Number(event.target.value))}
          className="field w-20"
          aria-label={`Количество для закупки: ${item.name}`}
        />
         <button
          className="btn flex-1 whitespace-nowrap bg-emerald-600 text-white hover:bg-emerald-700"
          disabled={purchase.isPending || qty < 1}
        >
          {purchase.isPending ? 'Везём...' : `Закупить · ${rub(qty * item.buyPrice)}`}
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2">
        {suggested > 0 ? (
          <button type="button" className="text-xs text-emerald-700 underline" onClick={() => setQty(suggested)}>
            По прогнозу на {FORECAST_DAYS} дня: {suggested} шт.
          </button>
        ) : (
          <span className="text-xs text-stone-400">Запаса хватит на {FORECAST_DAYS} дня</span>
        )}
        <button
          type="button"
          className="btn border border-stone-300 hover:bg-stone-50"
          disabled={item.qty === 0 || sale.isPending}
          onClick={() => sale.mutate({ storeId, productId: item.productId, qty: 1 })}
        >
          Продать 1 шт.
        </button>
      </div>
    </article>
  );
}

export function StockPanel({ store, maxStock }: { store: StoreView; maxStock: number }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Склад: {store.name}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {store.stock.map((item) => (
          <ProductCard key={item.productId} storeId={store.id} item={item} maxStock={maxStock} />
        ))}
      </div>
    </section>
  );
}