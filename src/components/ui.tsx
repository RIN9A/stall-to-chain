import type { ReactNode } from 'react';

export function Badge({ tone, children }: { tone: string; children: ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${tone}`}>{children}</span>;
}

export function Loading() {
  return <p className="py-6 text-center text-sm text-stone-500">Загружаем...</p>;
}

export function ErrorText({ error }: { error: Error }) {
  return <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">Не удалось загрузить: {error.message}</p>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-stone-500">{children}</p>;
}

export const tableClass =
  'w-full text-sm tabular-nums [&_td]:px-3 [&_td]:py-1.5 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-medium';
export const theadClass = 'sticky top-0 bg-stone-100 text-xs uppercase text-stone-500';
export const rowClass = 'border-t border-stone-100 hover:bg-amber-50/60';