import { describe, expect, it } from 'vitest';
import { decideOrder, type RuleParams } from './automation';
import { updateForecast } from './forecast';

const fixed: RuleParams = { enabled: true, threshold: 5, mode: 'fixed', qty: 20, coverDays: null };
const byForecast: RuleParams = { enabled: true, threshold: 5, mode: 'forecast', qty: null, coverDays: 3 };

describe('decideOrder', () => {
  it('не срабатывает, если остаток не ниже порога', () => {
    expect(decideOrder(fixed, 5, 0, 200)).toEqual({ kind: 'skip' });
  });

  it('не срабатывает, если правило выключено', () => {
    expect(decideOrder({ ...fixed, enabled: false }, 0, 0, 200)).toEqual({ kind: 'skip' });
  });

  it('фиксированный заказ', () => {
    expect(decideOrder(fixed, 2, 0, 200)).toEqual({ kind: 'order', qty: 20 });
  });

  it('заказ по прогнозу на N дней', () => {
    // прогноз 7.5 × 3 дня = 22.5 = 23, минус остаток 3 = 20
    expect(decideOrder(byForecast, 3, 7.5, 200)).toEqual({ kind: 'order', qty: 20 });
  });

  it('не заказывает больше, чем помещается на склад', () => {
    expect(decideOrder(fixed, 4, 0, 10)).toEqual({ kind: 'order', qty: 6 });
  });
});

describe('updateForecast', () => {
  it('сдвигает прогноз к фактическому спросу', () => {
    expect(updateForecast(5, 15)).toBe(8); // 0.7 × 5 + 0.3 × 15
  });

  it('не уходит за пределы', () => {
    expect(updateForecast(200, 1000)).toBe(200);
  });
});