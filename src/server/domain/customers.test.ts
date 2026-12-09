import { describe, expect, it } from 'vitest';
import { customersForDay, generateCustomers, pickProduct, serveCustomer } from './customers';
import { seededRandom } from './random';

describe('покупатели', () => {
  it('популярный товар выбирают чаще', () => {
    const random = seededRandom(1);
    const offers = [{ productId: 1, popularity: 3 }, { productId: 2, popularity: 1 }];
    const picks = Array.from({ length: 10_000 }, () => pickProduct(offers, random));
    const share = picks.filter((id) => id === 1).length / picks.length;

    expect(share).toBeCloseTo(0.75, 1);
  });

  it('поток покупателей в пределах ±20%', () => {
    const random = seededRandom(2);
    for (let i = 0; i < 100; i++) {
      const count = customersForDay(15, random);
      expect(count).toBeGreaterThanOrEqual(12);
      expect(count).toBeLessThanOrEqual(18);
    }
  });

  it('покупатель хочет 1–3 шт.', () => {
    const customers = generateCustomers([{ productId: 1, popularity: 1 }], 100, seededRandom(3));
    expect(customers.every((c) => c.want >= 1 && c.want <= 3)).toBe(true);
  });

  it('при нехватке товара продаёт остаток, остальное — упущенный спрос', () => {
    expect(serveCustomer(3, 1)).toEqual({ sold: 1, lost: 2 });
    expect(serveCustomer(2, 0)).toEqual({ sold: 0, lost: 2 });
  });
});