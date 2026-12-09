'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/api';
import { num, rub } from '@/lib/format';
import { Badge, ErrorText, Loading, rowClass, tableClass, theadClass } from './ui';

type Range = { fromDay?: number; toDay?: number };

export function ReportPanel({ day }: { day: number }) {
  const [range, setRange] = useState<Range>({});
  const report = useQuery({ queryKey: ['report', range], queryFn: () => api.report(range), placeholderData: keepPreviousData });
  const check = useQuery({ queryKey: ['reconciliation'], queryFn: api.reconciliation });

  const presets: { label: string; range: Range }[] = [
    { label: 'Всё время', range: {} },
    { label: 'Последние 7 дней', range: { fromDay: Math.max(1, day - 7) } },
    { label: 'Вчера', range: { fromDay: Math.max(1, day - 1), toDay: Math.max(1, day - 1) } },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {presets.map((preset) => (
          <button
            key={preset.label}
            className={`btn border ${JSON.stringify(preset.range) === JSON.stringify(range) ? 'border-stone-800 bg-stone-800 text-white' : 'border-stone-300'}`}
            onClick={() => setRange(preset.range)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {report.isPending ? <Loading /> : report.error ? <ErrorText error={report.error} /> : (() => {
        const r = report.data;
        const units = r.stores.reduce((acc, s) => ({ sold: acc.sold + s.soldUnits, lost: acc.lost + s.lostUnits }), { sold: 0, lost: 0 });
        return (
          <section className="space-y-2">
            <h3 className="font-semibold">Результат за дни {r.fromDay}–{r.toDay}</h3>
            <div className="overflow-x-auto rounded-xl border border-stone-200">
              <table className={`${tableClass} min-w-180`}>
                <thead className={theadClass}>
                  <tr>{['Точка', 'Выручка', 'Закупки', 'Аренда', 'Расширение', 'Результат', 'Продано', 'Упущено'].map((h) => <th key={h}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {r.stores.map((s) => (
                    <tr key={s.storeId} className={rowClass}>
                      <td>{s.storeName}</td>
                      <td>{rub(s.revenue)}</td>
                      <td>{rub(s.purchases)}</td>
                      <td>{rub(s.rent)}</td>
                      <td>{rub(s.expansion)}</td>
                      <td className={s.result >= 0 ? 'font-semibold text-emerald-700' : 'font-semibold text-red-600'}>{rub(s.result)}</td>
                      <td>{num(s.soldUnits)} шт.</td>
                      <td>{num(s.lostUnits)} шт.</td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-stone-300 font-semibold">
                    <td>Итого</td>
                    <td>{rub(r.total.revenue)}</td>
                    <td>{rub(r.total.purchases)}</td>
                    <td>{rub(r.total.rent)}</td>
                    <td>{rub(r.total.expansion)}</td>
                    <td className={r.total.result >= 0 ? 'text-emerald-700' : 'text-red-600'}>{rub(r.total.result)}</td>
                    <td>{num(units.sold)} шт.</td>
                    <td>{num(units.lost)} шт.</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-sm text-stone-600">
              <b>Результат = выручка − закупки − аренда − расширение.</b> Кассовый метод: закупка — расход в день оплаты.
              Вывод владельцу за период — <b>{rub(r.withdrawn)}</b> - не входит в расходы: это деньги, которые владелец забрал из бизнеса.
            </p>
          </section>
        );
      })()}

      {check.isPending ? <Loading /> : check.error ? <ErrorText error={check.error} /> : (
        <section className="space-y-2">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold">Сверка с журналом операций</h3>
            <Badge tone={check.data.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}>
              {check.data.ok ? 'Итоги сходятся' : 'Есть расхождения'}
            </Badge>
          </div>
          <ul className="space-y-1 text-sm">
            <CheckRow label="Касса бизнеса" hint="5 000 ₽ стартовых + сумма всех операций" {...check.data.cash} />
            <CheckRow label="Кошелёк владельца" hint="сумма всех выводов" {...check.data.ownerCash} />
            <li className="rounded-xl bg-stone-50 px-3 py-2">
              <b>Остатки товаров</b> <span className="text-stone-500">(сумма движений склада по операциям)</span>:{' '}
              {check.data.stockMismatches.length === 0
                ? 'все совпадают'
                : check.data.stockMismatches.map((m) => `${m.name}: ${m.actual} вместо ${m.expected}`).join(', ')}
            </li>
          </ul>
        </section>
      )}
    </div>
  );
}

function CheckRow({ label, hint, expected, actual }: { label: string; hint: string; expected: number; actual: number }) {
  const ok = expected === actual;
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-stone-50 px-3 py-2">
      <span><b>{label}</b> <span className="text-stone-500">({hint})</span></span>
      <span className={ok ? 'text-emerald-700' : 'text-red-600'}>
        по операциям {rub(expected)} · в игре {rub(actual)} {ok ? '✓' : '✗'}
      </span>
    </li>
  );
}