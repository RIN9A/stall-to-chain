"use client";

import { createContext, type ReactNode, use, useCallback, useState } from "react";

type Tone = "info" | "success" | "error";
type Entry = { id: string; text: string; tone: Tone; time: string };

const ActivityContext = createContext<{
  entries: Entry[];
  log: (text: string, tone?: Tone) => void;
} | null>(null);

const welcome: Entry = {
  id: "welcome",
  tone: "info",
  time: "",
  text: "Добро пожаловать! Склад пуст: закупите товар, затем закройте день",
};

export function ActivityProvider({children}: {children: ReactNode}) {
  const [entries, setEntires] = useState<Entry[]>([welcome]);

  const log = useCallback((text: string, tone: Tone = 'info') => {
    const entry = {id: crypto.randomUUID(), text, tone, time: new Date().toLocaleTimeString('ru-RU')};
    setEntires((prev) => [entry, ...prev].slice(0, 30));
  }, []);

  return <ActivityContext value={{ entries, log }}>{children}</ActivityContext>;
}

export function useActivity() {
  const context = use(ActivityContext);
  if(!context) throw new Error('useActivity нужно использовать внутри ActivityProvider');
  return context;
}

const toneClass: Record<Tone, string> = {
  info: 'border-stone-200 bg-stone-50',
  success: 'border-emerald-200 bg-emerald-50',
  error: 'border-red-200 bg-red-50 text-red-800',
};

export function ActivityFeed() {
  const { entries } = useActivity();

  return (
    <section className="card">
      <h2 className="mb-3 font-semibold">Что произошло</h2>
      <ol className="max-h-64 space-y-2 overflow-y-auto pr-1" aria-live="polite">
        {entries.map((entry) => (
          <li key={entry.id} className={`rounded-xl border px-3 py-2 text-sm ${toneClass[entry.tone]}`}>
            {entry.time && <span className="mr-2 text-xs text-stone-400">{entry.time}</span>}
            {entry.text}
          </li>
        ))}
      </ol>
    </section>
  );
}

