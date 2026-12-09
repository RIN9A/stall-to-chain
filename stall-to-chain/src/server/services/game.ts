import { DB } from "../db/client";
import { STAGES } from "../domain/stages";
import * as repo from "@/server/db/repo";
import { isUnlocked } from "@/server/domain/operations";

export function getGameView(db: DB) {
  const state = repo.getState(db);
  const stage = STAGES[state.stage];

  const stores = repo.listStores(db).map((store) => ({
    ...store,
    stock: repo
      .listStock(db, store.id)
      .filter((item) => isUnlocked(item.unlockStage, state.stage)),
  }));

  return {
    ...state,
    stageTitle: stage.title,
    maxStock: stage.maxStock,
    stores,
  };
}
