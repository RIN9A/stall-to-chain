import type { DB } from '@/server/db/client';
import * as repo from '@/server/db/repo';
import { START_CASH } from '@/server/domain/stages';

export function reconcile(db: DB) {
  const state = repo.getState(db);
  const totals = repo.sumOperations(db);
  const stock = repo.stockVsOperations(db);

  const cash = { expected: START_CASH + totals.cashDelta, actual: state.cash };
  const ownerCash = { expected: totals.withdrawn, actual: state.ownerCash };
  const stockMismatches = stock.filter((row) => row.actual !== row.expected);

  return {
    ok: cash.expected === cash.actual && ownerCash.expected === ownerCash.actual && stockMismatches.length === 0,
    cash,
    ownerCash,
    stockMismatches,
  };
}