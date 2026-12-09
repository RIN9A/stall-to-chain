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

type Totals = { revenue: number; purchases: number; rent: number; expansion: number; result: number };

// Результат = выручка − закупки − аренда − расширение (кассовый метод).
export function getReport(db: DB, range: { fromDay?: number; toDay?: number }) {
  const { day } = repo.getState(db);
  const period = { fromDay: range.fromDay ?? 1, toDay: range.toDay ?? day };

  const rows = repo.sumByStore(db, period);
  const demand = new Map(repo.demandByStore(db, period).map((row) => [row.storeId, row]));

  const stores = rows
    .filter((row) => row.storeId !== null)
    .map((row) => {
      const d = demand.get(row.storeId!);
      return {
        ...row,
        result: row.revenue - row.purchases - row.rent - row.expansion,
        soldUnits: d?.sold ?? 0,
        lostUnits: d ? d.demand - d.sold : 0,
      };
    });

  const total = stores.reduce<Totals>(
    (acc, s) => ({
      revenue: acc.revenue + s.revenue,
      purchases: acc.purchases + s.purchases,
      rent: acc.rent + s.rent,
      expansion: acc.expansion + s.expansion,
      result: acc.result + s.result,
    }),
    { revenue: 0, purchases: 0, rent: 0, expansion: 0, result: 0 },
  );

  const withdrawn = rows.reduce((sum, row) => sum + row.withdrawn, 0);

  return { ...period, stores, total, withdrawn };
}