'use client';

import type { GameView, StoreView } from '@/lib/api';
import { rub } from '@/lib/format';

type Outcome = 'served' | 'partial' | 'left';
type LastDay = NonNullable<StoreView['lastDay']>;

const MAX_VISIBLE = 12;
const SHELF_COLORS = [
  'bg-sky-400', 'bg-orange-400', 'bg-amber-800', 'bg-pink-400',
  'bg-yellow-600', 'bg-slate-300', 'bg-stone-700', 'bg-rose-300',
];

const OUTCOMES: Record<Outcome, { body: string; mark: string; label: string }> = {
  served: { body: 'bg-emerald-500', mark: '✓', label: 'купили всё' },
  partial: { body: 'bg-amber-400', mark: '½', label: 'купили часть' },
  left: { body: 'bg-red-400', mark: '✗', label: 'ушли ни с чем' },
};

function toVisitors(day: LastDay): Outcome[] {
  const scale = Math.min(1, MAX_VISIBLE / Math.max(day.customers, 1));
  const left = { served: Math.ceil(day.served * scale), partial: Math.ceil(day.partial * scale), left: Math.ceil(day.leftEmpty * scale) };

  const visitors: Outcome[] = [];
  while (left.served + left.partial + left.left > 0) {
    for (const outcome of ['served', 'partial', 'left'] as const) {
      if (left[outcome] > 0) {
        visitors.push(outcome);
        left[outcome]--;
      }
    }
  }
  return visitors;
}

function Building({ store, stage, maxStock }: { store: StoreView; stage: GameView['stage']; maxStock: number }) {
  return (
    <div className={`absolute bottom-6 left-1/2 -translate-x-1/2 ${stage === 'stall' ? 'w-44' : 'w-72'}`}>
      <div className="h-6 rounded-t-lg bg-[repeating-linear-gradient(90deg,#ef4444_0_16px,#fff7ed_16px_32px)] shadow" />
      <div className="rounded-b-lg border-4 border-t-0 border-amber-800 bg-amber-100 p-2">
        <p className="mb-2 truncate rounded bg-amber-800 px-2 py-0.5 text-center text-xs font-semibold text-amber-50">
          {store.name}
        </p>
        <div className="flex h-16 items-end gap-1 rounded bg-white/80 px-1 pt-1">
          {store.stock.map((item, i) => (
            <div
              key={item.productId}
              title={`${item.name}: ${item.qty} шт.`}
              className={`flex-1 rounded-t transition-all duration-700 ${SHELF_COLORS[i % SHELF_COLORS.length]}`}
              style={{ height: `${item.qty === 0 ? 0 : Math.max(6, (item.qty / maxStock) * 100)}%` }}
            />
          ))}
        </div>
        <div className="mt-2 h-3 rounded bg-amber-700" />
      </div>
    </div>
  );
}

function Customer({ outcome, index }: { outcome: Outcome; index: number }) {
  const style = OUTCOMES[outcome];
  return (
    <div className="customer z-10 flex flex-col items-center" style={{ animationDelay: `${index * 0.35}s` }}>
      <span className="customer-mark mb-0.5 rounded-full bg-white px-1.5 text-xs font-bold shadow">{style.mark}</span>
      <div className="h-4 w-4 rounded-full bg-orange-200" />
      <div className={`h-6 w-5 rounded-t-lg ${style.body}`} />
    </div>
  );
}

export function StoreScene({ store, stage, maxStock }: { store: StoreView; stage: GameView['stage']; maxStock: number }) {
  const day = store.lastDay;
  const visitors = day ? toVisitors(day) : [];

  return (
    <section className="card space-y-3 overflow-hidden p-0">
      <div className="relative h-56 bg-linear-to-b from-sky-200 to-amber-50">
        <Building store={store} stage={stage} maxStock={maxStock} />

        {/* key = день: при новом дне анимация запускается заново */}
        <div key={day?.day ?? 0} className="absolute inset-x-0 bottom-6 flex h-16 items-end gap-1 px-2">
          {visitors.map((outcome, i) => (
            <Customer key={i} outcome={outcome} index={i} />
          ))}
        </div>

        <div className="absolute inset-x-0 bottom-0 h-6 bg-stone-300" />

        {!day && (
          <p className="absolute left-3 top-3 rounded-lg bg-white/80 px-3 py-1 text-sm text-stone-600">
            Покупатели придут, когда вы закроете день
          </p>
        )}
      </div>

      {day && (
        <div className="space-y-2 px-4 pb-4">
          <h2 className="font-semibold">Итоги дня {day.day}</h2>
          <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3 xl:grid-cols-6">
            <Stat label="Покупателей" value={String(day.customers)} />
            {(['served', 'partial', 'left'] as const).map((outcome) => (
              <Stat
                key={outcome}
                label={OUTCOMES[outcome].label}
                value={String(outcome === 'left' ? day.leftEmpty : day[outcome])}
                dot={OUTCOMES[outcome].body}
              />
            ))}
            <Stat label="Выручка" value={rub(day.revenue)} />
            <Stat label="Упущено" value={`${day.lost} шт.`} />
          </dl>
        </div>
      )}
    </section>
  );
}

function Stat({ label, value, dot }: { label: string; value: string; dot?: string }) {
  return (
    <div className="rounded-xl bg-stone-50 px-3 py-2">
      <dt className="flex items-center gap-1.5 text-xs text-stone-500">
        {dot && <span className={`h-2 w-2 rounded-full ${dot}`} />}
        {label}
      </dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}