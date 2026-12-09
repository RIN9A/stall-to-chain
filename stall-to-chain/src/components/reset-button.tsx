'use client';

import { api } from '@/lib/api';
import { useGameMutation } from '@/lib/hooks';

export function ResetButton() {
  const reset = useGameMutation(api.reset, () => 'Игра начата заново: 5 000 ₽ в кассе, пустой ларёк');

  return (
    <button
      className="btn text-stone-500 hover:text-red-600"
      disabled={reset.isPending}
      onClick={() => {
        if (confirm('Удалить весь прогресс и начать заново?')) reset.mutate();
      }}
    >
      Начать заново
    </button>
  );
}