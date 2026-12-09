import { CATALOG } from "../domain/catalog";
import { START_CASH } from "../domain/stages";
import { DB } from "./client";
import { insertStore } from "./repo";

export function seed(db: DB) {
  const exists = db.prepare("SELECT 1 FROM game_state WHERE id = 1").get();
  if (exists) return;

  db.transaction(() => {
    db.prepare(
      "INSERT INTO game_state (id, day, stage, cash) VALUES (1, 1, 'stall', ?)",
    ).run(START_CASH);

    const insertProduct = db.prepare(
      `INSERT INTO products (name, buy_price, sell_price, popularity, unlock_stage)
       VALUES (@name, @buyPrice, @sellPrice, @popularity, @unlockStage)`,
    );
    for (const item of CATALOG) insertProduct.run(item);

    insertStore(db, 'Ларёк у метро', 1);
  })();
}
