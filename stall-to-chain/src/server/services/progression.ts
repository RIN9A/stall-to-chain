import type { DB } from '@/server/db/client';
import * as repo from '@/server/db/repo';
import { DomainError } from '@/server/domain/errors';
import { expansionBlockers, nextExpansion } from '@/server/domain/progression';
import { STAGES } from '@/server/domain/stages';

export function getProgress(db: DB) {
  const state = repo.getState(db);
  const revenue = repo.totalRevenue(db);
  const expansion = nextExpansion(state.stage, repo.listStores(db).length);

  return {
    stage: state.stage,
    stageTitle: STAGES[state.stage].title,
    revenue,
    next: expansion && { ...expansion, blockers: expansionBlockers(expansion, revenue, state.cash) },
  };
}

export function expand(db: DB) {
  return db.transaction(() => {
    const state = repo.getState(db);
    const stores = repo.listStores(db);
    const revenue = repo.totalRevenue(db);
    const expansion = nextExpansion(state.stage, stores.length);

    if (!expansion) throw new DomainError('Сеть уже максимального размера');
    const blockers = expansionBlockers(expansion, revenue, state.cash);
    if (blockers.length > 0) throw new DomainError(blockers.join('. '));

    let storeId: number;
    if (expansion.kind === 'shop') {
      storeId = stores[0].id;
      repo.renameStore(db, storeId, 'Магазин у метро');
      repo.setStage(db, 'shop');
    } else {
      storeId = repo.insertStore(db, `Магазин №${stores.length + 1}`, state.day);
      repo.setStage(db, 'chain');
    }

    repo.updateCash(db, -expansion.cost);
    repo.insertOperation(db, {
      day: state.day,
      type: 'expansion',
      storeId,
      productId: null,
      qty: 0,
      unitPrice: expansion.cost,
      amount: -expansion.cost,
      stockAfter: null,
      cashAfter: state.cash - expansion.cost,
      source: 'manual',
    });

    return getProgress(db);
  })();
}