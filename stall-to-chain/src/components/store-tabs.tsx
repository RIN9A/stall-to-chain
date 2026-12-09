import type { StoreView } from '@/lib/api';

export function StoreTabs({ stores, activeId, onSelect }: {
  stores: StoreView[];
  activeId: number;
  onSelect: (id: number) => void;
}) {
  if (stores.length < 2) return null;

  return (
    <nav className="flex gap-2 overflow-x-auto" aria-label="Точки сети">
      {stores.map((store) => (
        <button
          key={store.id}
          onClick={() => onSelect(store.id)}
          aria-current={store.id === activeId ? 'page' : undefined}
          className={`btn whitespace-nowrap ${store.id === activeId ? 'bg-stone-800 text-white' : 'bg-white border border-stone-300'}`}
        >
          {store.name}
        </button>
      ))}
    </nav>
  );
}