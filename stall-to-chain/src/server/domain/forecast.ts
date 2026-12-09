export const FORECAST_ALPHA = 0.3;
export const FORECAST_MAX = 200;

// Экспоненциальное сглаживание: новый прогноз = 70% старого + 30% сегодняшнего спроса
export function updateForecast(previous: number, demand: number) {
  const next = (1 - FORECAST_ALPHA) * previous + FORECAST_ALPHA * demand;
  const clamped = Math.min(Math.max(next, 0), FORECAST_MAX);
  return Math.round(clamped * 100) / 100;
}