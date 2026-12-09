export const schema = `
CREATE TABLE IF NOT EXISTS game_state (
  id         INTEGER PRIMARY KEY CHECK (id = 1),
  day        INTEGER NOT NULL,
  stage      TEXT    NOT NULL CHECK (stage IN ('stall', 'shop', 'chain')),
  cash       INTEGER NOT NULL,
  owner_cash INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS stores (
  id         INTEGER PRIMARY KEY,
  name       TEXT    NOT NULL,
  opened_day INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id           INTEGER PRIMARY KEY,
  name         TEXT    NOT NULL UNIQUE,
  buy_price    INTEGER NOT NULL CHECK (buy_price > 0),
  sell_price   INTEGER NOT NULL CHECK (sell_price > buy_price),
  popularity   REAL    NOT NULL CHECK (popularity > 0),
  unlock_stage TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS stock (
  store_id   INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  qty        INTEGER NOT NULL DEFAULT 0 CHECK (qty >= 0),
  PRIMARY KEY (store_id, product_id)
);

CREATE TABLE IF NOT EXISTS automation_rules (
  id         INTEGER PRIMARY KEY,
  store_id   INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  threshold  INTEGER NOT NULL CHECK (threshold >= 0),
  mode       TEXT    NOT NULL CHECK (mode IN ('fixed', 'forecast')),
  qty        INTEGER CHECK (qty > 0),        -- для mode = 'fixed'
  cover_days INTEGER CHECK (cover_days > 0), -- для mode = 'forecast'
  enabled    INTEGER NOT NULL DEFAULT 1
);

-- amount: изменение кассы (+ приход, − расход)
-- qty:    изменение склада (+ поставка, − продажа)
CREATE TABLE IF NOT EXISTS operations (
  id          INTEGER PRIMARY KEY,
  day         INTEGER NOT NULL,
  type        TEXT    NOT NULL CHECK (type IN ('purchase', 'sale', 'rent', 'expansion', 'withdrawal')),
  store_id    INTEGER REFERENCES stores(id),
  product_id  INTEGER REFERENCES products(id),
  qty         INTEGER NOT NULL DEFAULT 0,
  unit_price  INTEGER NOT NULL DEFAULT 0,
  amount      INTEGER NOT NULL,
  stock_after INTEGER,
  cash_after  INTEGER NOT NULL,
  source      TEXT    NOT NULL CHECK (source IN ('manual', 'auto', 'simulation')),
  rule_id     INTEGER REFERENCES automation_rules(id) ON DELETE SET NULL,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_operations_store_day ON operations(store_id, day);
CREATE INDEX IF NOT EXISTS idx_operations_type ON operations(type);

CREATE TABLE IF NOT EXISTS automation_events (
  id           INTEGER PRIMARY KEY,
  day          INTEGER NOT NULL,
  rule_id      INTEGER NOT NULL REFERENCES automation_rules(id) ON DELETE CASCADE,
  status       TEXT    NOT NULL CHECK (status IN ('ordered', 'no_money', 'no_space')),
  operation_id INTEGER REFERENCES operations(id),
  message      TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS demand_log (
  day        INTEGER NOT NULL,
  store_id   INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  demand     INTEGER NOT NULL, -- сколько хотели купить
  sold       INTEGER NOT NULL, -- сколько продали (упущено = demand − sold)
  PRIMARY KEY (day, store_id, product_id)
);

CREATE TABLE IF NOT EXISTS forecasts (
  store_id   INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  value      REAL    NOT NULL,
  PRIMARY KEY (store_id, product_id)
);

CREATE TABLE IF NOT EXISTS forecast_log (
  id         INTEGER PRIMARY KEY,
  day        INTEGER NOT NULL,
  store_id   INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  demand     INTEGER NOT NULL,
  old_value  REAL    NOT NULL,
  new_value  REAL    NOT NULL
);

CREATE TABLE IF NOT EXISTS day_reports (
  day        INTEGER NOT NULL,
  store_id   INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  customers  INTEGER NOT NULL,
  served     INTEGER NOT NULL, -- купили всё, что хотели
  partial    INTEGER NOT NULL, -- купили часть
  left_empty INTEGER NOT NULL, -- ушли без покупки
  sold       INTEGER NOT NULL,
  lost       INTEGER NOT NULL,
  revenue    INTEGER NOT NULL,
  rent       INTEGER NOT NULL,
  PRIMARY KEY (day, store_id)
);
`;
