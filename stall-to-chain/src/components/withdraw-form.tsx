'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { rub } from '@/lib/format';
import { useGameMutation } from '@/lib/hooks';

export function WithdrawForm({ cash }: { cash: number }) {
  const [amount, setAmount] = useState(500);
  const withdraw = useGameMutation(
    api.withdraw,
    (r, value) => `Владелец забрал ${rub(value)}. Касса ${rub(r.cashAfter)}, кошелёк владельца ${rub(r.ownerCash)}`,
  );

  return (
    <section className="card space-y-3">
      <h2 className="font-semibold">Забрать прибыль</h2>
      <p className="text-xs text-stone-500">
        Деньги переходят из кассы бизнеса в кошелёк владельца. Это не расход: результат периода не меняется.
      </p>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          withdraw.mutate(amount);
        }}
      >
        <input
          type="number"
          min={1}
          value={amount}
          onChange={(event) => setAmount(Number(event.target.value))}
          className="field w-28"
          aria-label="Сумма вывода"
        />
        <button
          className="btn flex-1 border border-stone-300 hover:bg-stone-50"
          disabled={withdraw.isPending || amount < 1 || amount > cash}
        >
          Забрать себе
        </button>
      </form>
    </section>
  );
}