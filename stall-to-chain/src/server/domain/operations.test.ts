import { describe, expect, it } from 'vitest';
import { purchase, sell, withdraw } from './operations';

describe('purchase', () => {
  const base = { qty: 10, buyPrice: 30, stock: 0, cash: 1000, maxStock: 50 };

  it('увеличивает склад и уменьшает кассу', () => {
    expect(purchase(base)).toEqual({ cashDelta: -300, stockDelta: 10 });
  });

  it('отклоняет заказ, если не хватает денег', () => {
    expect(() => purchase({ ...base, cash: 100 })).toThrow('Не хватает денег');
  });

  it('отклоняет заказ сверх лимита склада', () => {
    expect(() => purchase({ ...base, stock: 45 })).toThrow('место только для 5');
  });

  it('запрещает закупки при кассе в минусе', () => {
    expect(() => purchase({ ...base, cash: -50 })).toThrow('Касса в минусе');
  });
});

describe('sell', () => {
  it('уменьшает склад и увеличивает кассу', () => {
    expect(sell({ qty: 3, sellPrice: 50, stock: 10 })).toEqual({ cashDelta: 150, stockDelta: -3 });
  });

  it('не продаёт товар, которого нет', () => {
    expect(() => sell({ qty: 1, sellPrice: 50, stock: 0 })).toThrow('нет в наличии');
    expect(() => sell({ qty: 5, sellPrice: 50, stock: 2 })).toThrow('только 2');
  });
});

describe('withdraw', () => {
  it('не даёт вывести больше, чем в кассе', () => {
    expect(() => withdraw({ amount: 600, cash: 500 })).toThrow('только 500');
  });

  it('отклоняет нецелую сумму', () => {
    expect(() => withdraw({ amount: 10.5, cash: 500 })).toThrow('целое число');
  });
});