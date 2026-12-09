import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { schema } from "./schema";
import { config } from "../config";
import { seed } from "./seed";

export type DB = Database.Database;

export function createDb(path: string): DB {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });

  const db = new Database(path);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.function("ru_lower", { deterministic: true }, (value) =>
    typeof value === "string" ? value.toLowerCase() : value,
  );
  db.exec(schema);
  seed(db);
  return db;
}

const globalForDb = globalThis as unknown as { db?: DB };

export function getDb(): DB {
  globalForDb.db ??= createDb(config.dbPath);
  return globalForDb.db;
}
