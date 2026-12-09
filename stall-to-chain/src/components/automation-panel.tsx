'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api, type GameView, type Rule, type RuleInput } from '@/lib/api';
import { useGameMutation } from '@/lib/hooks';
import { AUTOMATION_STATUSES } from '@/lib/labels';
import { Badge, Empty, ErrorText, Loading, rowClass, tableClass, theadClass } from './ui';

export function ruleText(rule: Rule) {
  const action = rule.mode === 'fixed' ? `заказать ${rule.qty} шт.` : `заказать запас на ${rule.coverDays} дн. по прогнозу`;
  return `если «${rule.productName}» меньше ${rule.threshold} шт. — ${action}`;
}

export function AutomationPanel({ game }: { game: GameView }) {
  if (game.stage === 'stall') {
    return (
      <div className="rounded-xl bg-stone-50 p-4 text-sm">
        <p className="font-semibold">Откроется на этапе «Магазин»</p>
        <p className="text-stone-600">
          Правила сами заказывают товар в конце дня, когда остаток падает ниже порога. Пока закупайте вручную —
          и следите за выручкой в карточке «Следующий шаг».
        </p>
      </div>
    );
  }
  return <AutomationEditor game={game} />;
}

function AutomationEditor({ game }: { game: GameView }) {
  const [form, setForm] = useState({
    storeId: game.stores[0].id,
    productId: game.stores[0].stock[0].productId,
    threshold: 10,
    mode: 'forecast' as RuleInput['mode'],
    qty: 30,
    coverDays: 3,
  });
  const set = (patch: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...patch }));

  const rules = useQuery({ queryKey: ['rules'], queryFn: api.rules });
  const events = useQuery({ queryKey: ['automation-events'], queryFn: api.automationEvents });
  const storeName = (id: number) => game.stores.find((s) => s.id === id)?.name ?? `точка #${id}`;

  const create = useGameMutation(api.createRule, (rule) => `Правило #${rule.id} создано: ${ruleText(rule)}`);
  const toggle = useGameMutation(
    ({ id, enabled }: { id: number; enabled: boolean }) => api.toggleRule(id, enabled),
    (rule) => `Правило #${rule.id} ${rule.enabled ? 'включено' : 'выключено'}`,
  );

  const products = game.stores.find((s) => s.id === form.storeId)!.stock;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const base = { storeId: form.storeId, productId: form.productId, threshold: form.threshold };
    create.mutate(form.mode === 'fixed' ? { ...base, mode: 'fixed', qty: form.qty } : { ...base, mode: 'forecast', coverDays: form.coverDays });
  }

  return (
    <div className="space-y-5">
      <form onSubmit={submit} className="space-y-3 rounded-xl bg-stone-50 p-4">
        <h3 className="font-semibold">Новое правило</h3>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {game.stores.length > 1 && (
            <select className="field" value={form.storeId} onChange={(e) => set({ storeId: Number(e.target.value) })}>
              {game.stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
          <span>Если</span>
          <select className="field" value={form.productId} onChange={(e) => set({ productId: Number(e.target.value) })}>
            {products.map((p) => <option key={p.productId} value={p.productId}>{p.name}</option>)}
          </select>
          <span>меньше</span>
          <input type="number" min={0} className="field w-20" value={form.threshold} onChange={(e) => set({ threshold: Number(e.target.value) })} />
          <span>шт. —</span>
          <select className="field" value={form.mode} onChange={(e) => set({ mode: e.target.value as RuleInput['mode'] })}>
            <option value="forecast">заказать запас по прогнозу на</option>
            <option value="fixed">заказать фиксированно</option>
          </select>
          {form.mode === 'forecast' ? (
            <>
              <input type="number" min={1} max={30} className="field w-20" value={form.coverDays} onChange={(e) => set({ coverDays: Number(e.target.value) })} />
              <span>дн.</span>
            </>
          ) : (
            <>
              <input type="number" min={1} className="field w-20" value={form.qty} onChange={(e) => set({ qty: Number(e.target.value) })} />
              <span>шт.</span>
            </>
          )}
        </div>
        <p className="text-xs text-stone-500">
          Правила проверяются в конце каждого дня. Если денег не хватает, заказ пропускается, а причина попадает в журнал ниже.
        </p>
        <button className="btn bg-emerald-600 text-white hover:bg-emerald-700" disabled={create.isPending}>Добавить правило</button>
      </form>

      <section className="space-y-2">
        <h3 className="font-semibold">Правила</h3>
        {rules.isPending ? <Loading /> : rules.error ? <ErrorText error={rules.error} /> : rules.data.length === 0 ? (
          <Empty>Правил пока нет</Empty>
        ) : (
          <ul className="space-y-2">
            {rules.data.map((rule) => (
              <li key={rule.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm ${rule.enabled ? 'border-emerald-200' : 'border-stone-200 opacity-60'}`}>
                <span>
                  <b>#{rule.id}</b> {game.stores.length > 1 && `${storeName(rule.storeId)}: `}{ruleText(rule)}
                </span>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={rule.enabled}
                    disabled={toggle.isPending}
                    onChange={(e) => toggle.mutate({ id: rule.id, enabled: e.target.checked })}
                  />
                  {rule.enabled ? 'включено' : 'выключено'}
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="font-semibold">Журнал срабатываний</h3>
        {events.isPending ? <Loading /> : events.error ? <ErrorText error={events.error} /> : events.data.length === 0 ? (
          <Empty>Правила ещё не срабатывали. Закройте день, когда остаток упадёт ниже порога.</Empty>
        ) : (
          <div className="max-h-80 overflow-auto rounded-xl border border-stone-200">
            <table className={`${tableClass} min-w-160`}>
              <thead className={theadClass}>
                <tr>{['День', 'Правило', 'Товар', 'Статус', 'Что произошло'].map((h) => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {events.data.map((e) => (
                  <tr key={e.id} className={rowClass}>
                    <td>{e.day}</td>
                    <td>#{e.ruleId}</td>
                    <td>{e.productName}</td>
                    <td><Badge tone={AUTOMATION_STATUSES[e.status].tone}>{AUTOMATION_STATUSES[e.status].label}</Badge></td>
                    <td>{e.message}{e.operationId && <span className="text-stone-400"> · операция #{e.operationId}</span>}</td>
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