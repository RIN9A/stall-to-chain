'use client';

import { useState } from 'react';
import type { GameView } from '@/lib/api';
import { AdaptationPanel } from './adaptation-panel';
import { AutomationPanel } from './automation-panel';
import { OperationsTable } from './operations-table';
import { ReportPanel } from './report-panel';

const TABS = [
  { id: 'operations', label: 'Журнал операций' },
  { id: 'report', label: 'Отчёт и сверка' },
  { id: 'automation', label: 'Автоматизация' },
  { id: 'adaptation', label: 'Адаптация' },
] as const;

type TabId = (typeof TABS)[number]['id'];

export function GameTabs({ game }: { game: GameView }) {
  const [tab, setTab] = useState<TabId>('operations');

  return (
    <section className="card space-y-4">
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-stone-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition ${
              tab === t.id ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            {t.label}
            {t.id === 'automation' && game.stage === 'stall' && <span className="ml-1 text-xs text-stone-400">(с магазина)</span>}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {tab === 'operations' && <OperationsTable game={game} />}
        {tab === 'report' && <ReportPanel day={game.day} />}
        {tab === 'automation' && <AutomationPanel game={game} />}
        {tab === 'adaptation' && <AdaptationPanel game={game} />}
      </div>
    </section>
  );
}