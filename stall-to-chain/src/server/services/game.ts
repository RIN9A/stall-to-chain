import type { DB } from "@/server/db/client";
import * as repo from "@/server/db/repo";
import { seed } from "@/server/db/seed";
import { isUnlocked } from "@/server/domain/operations";
import { STAGES } from "@/server/domain/stages";
import { getProgress } from "./progression";

export function getGameView(db: DB) {
  const state = repo.getState(db);
  const stage = STAGES[state.stage];

  const lastDays = new Map(
    repo.lastDayReports(db).map((report) => [report.storeId, report]),
  );

  const stores = repo.listStores(db).map((store) => ({
    ...store,
    stock: repo
      .listStock(db, store.id)
      .filter((item) => isUnlocked(item.unlockStage, state.stage)),
    lastDay: lastDays.get(store.id) ?? null,
  }));

  return {
    ...state,
    stageTitle: stage.title,
    maxStock: stage.maxStock,
    rentPerDay: stage.rentPerDay,
    stores,
    progress: getProgress(db),
  };
}

// «Начать заново»: удаляем всё и создаём стартовое состояние
export function resetGame(db: DB) {
  db.transaction(() => {
    for (const table of [
      "automation_events",
      "forecast_log",
      "forecasts",
      "demand_log",
      "operations",
      "day_reports",
      "automation_rules",
      "stock",
      "stores",
      "products",
      "game_state",
    ]) {
      db.prepare(`DELETE FROM ${table}`).run();
    }
    seed(db);
  })();
  return getGameView(db);
}
