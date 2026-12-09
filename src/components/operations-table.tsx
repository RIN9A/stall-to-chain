'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api, type GameView, type OperationFilters } from '@/lib/api';
import { num, rub, signed } from '@/lib/format';
import { useDebounced } from '@/lib/hooks';
import { OPERATION_TYPES, SOURCES } from '@/lib/labels';
import { Badge, Empty, ErrorText, Loading, rowClass, tableClass, theadClass } from './ui';

const PAGE_SIZE = 50;
const toNumber = (value: string) => (value ? Number(value) : undefined);

export function OperationsTable({ game }: { game: GameView }) {
  const [filters, setFilters] = useState<OperationFilters>({});
  const [page, setPage] = useState(1);
  const debounced = useDebounced(filters);

  const { data, isPending, error, isFetching } = useQuery({
    queryKey: ['operations', debounced, page],
    queryFn: () => api.operations({ ...debounced, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const update = (patch: Partial<OperationFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
  };

  const products = game.stores[0].stock;
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="search"
          placeholder="Поиск по товару или точке"
          className="field sm:col-span-2"
          value={filters.q ?? ''}
          onChange={(e) => update({ q: e.target.value || undefined })}
        />
        <select
          className="field"
          value={filters.type ?? ''}
          onChange={(e) => update({ type: (e.target.value || undefined) as OperationFilters['type'] })}
        >
          <option value="">Все типы</option>
          {Object.entries(OPERATION_TYPES).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select
          className="field"
          value={filters.source ?? ''}
          onChange={(e) => update({ source: (e.target.value || undefined) as OperationFilters['source'] })}
        >
          <option value="">Все источники</option>
          {Object.entries(SOURCES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select className="field" value={filters.productId ?? ''} onChange={(e) => update({ productId: toNumber(e.target.value) })}>
          <option value="">Все товары</option>
          {products.map((p) => <option key={p.productId} value={p.productId}>{p.name}</option>)}
        </select>
        {game.stores.length > 1 && (
          <select className="field" value={filters.storeId ?? ''} onChange={(e) => update({ storeId: toNumber(e.target.value) })}>
            <option value="">Все точки</option>
            {game.stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        <input type="number" min={1} placeholder="С дня" className="field" value={filters.fromDay ?? ''} onChange={(e) => update({ fromDay: toNumber(e.target.value) })} />
        <input type="number" min={1} placeholder="По день" className="field" value={filters.toDay ?? ''} onChange={(e) => update({ toDay: toNumber(e.target.value) })} />
      </div>

      {isPending ? <Loading /> : error ? <ErrorText error={error} /> : (
        <>
          <p className="rounded-xl bg-stone-50 px-3 py-2 text-sm">
            Найдено <b>{num(data.total)}</b> операций · по кассе <b>{signed(data.amount, rub)}</b> · по складу{' '}
            <b>{signed(data.qty)} шт.</b>
            <span className="block text-xs text-stone-500">Итоги считаются по всем найденным записям, а не только по этой странице.</span>
          </p>

          {data.items.length === 0 ? <Empty>По этим фильтрам операций нет</Empty> : (
            <div className={`max-h-120 overflow-auto rounded-xl border border-stone-200 ${isFetching ? 'opacity-60' : ''}`}>
              <table className={`${tableClass} min-w-225`}>
                <thead className={theadClass}>
                  <tr>
                    {['№', 'День', 'Тип', 'Точка', 'Товар', 'Кол-во', 'Цена', 'Сумма', 'Остаток после', 'Касса после', 'Источник'].map((h) => <th key={h}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((op) => (
                    <tr key={op.id} className={rowClass}>
                      <td className="text-stone-400">{op.id}</td>
                      <td>{op.day}</td>
                      <td><Badge tone={OPERATION_TYPES[op.type].tone}>{OPERATION_TYPES[op.type].label}</Badge></td>
                      <td>{op.storeName ?? '—'}</td>
                      <td>{op.productName ?? '—'}</td>
                      <td className={op.qty > 0 ? 'text-sky-700' : op.qty < 0 ? 'text-stone-700' : 'text-stone-400'}>
                        {op.qty ? signed(op.qty) : '—'}
                      </td>
                      <td>{op.unitPrice ? rub(op.unitPrice) : '—'}</td>
                      <td className={op.amount >= 0 ? 'font-medium text-emerald-700' : 'font-medium text-red-600'}>{signed(op.amount, rub)}</td>
                      <td>{op.stockAfter ?? '—'}</td>
                      <td>{rub(op.cashAfter)}</td>
                      <td className="whitespace-nowrap">
                        {SOURCES[op.source]}
                        {op.ruleId && <span className="text-stone-400"> · правило #{op.ruleId}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between text-sm">
            <button className="btn border border-stone-300" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>← Новее</button>
            <span>Страница {page} из {pages}</span>
            <button className="btn border border-stone-300" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Старее →</button>
          </div>
        </>
      )}
    </div>
  );
}