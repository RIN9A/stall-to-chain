import type { DB } from '@/server/db/client';
import * as repo from '@/server/db/repo';
import { FORECAST_ALPHA, FORECAST_MAX, updateForecast } from '@/server/domain/forecast';
import { FORECAST_START } from '@/server/domain/stages';

export function updateForecasts(db: DB, day: number) {
  for (const row of repo.listDemandForDay(db, day)) {
    const newValue = updateForecast(row.forecast, row.demand);
    repo.setForecast(db, row.storeId, row.productId, newValue);
    repo.insertForecastLog(db, {
      day,
      storeId: row.storeId,
      productId: row.productId,
      demand: row.demand,
      oldValue: row.forecast,
      newValue,
    });
  }
}

export function getAdaptation(db: DB) {
  return {
    params: { start: FORECAST_START, alpha: FORECAST_ALPHA, max: FORECAST_MAX },
    forecasts: repo.listForecasts(db),
    log: repo.listForecastLog(db),
  };
}

// Сбрасывает только прогнозы. Операции и статистика спроса не меняются
export function resetAdaptation(db: DB) {
  db.transaction(() => repo.resetForecasts(db, FORECAST_START))();
  return getAdaptation(db);
}