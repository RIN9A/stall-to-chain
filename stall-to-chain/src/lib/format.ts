const rubFormat = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });

export const rub = (value: number) => rubFormat.format(value);
export const num = (value: number) => value.toLocaleString('ru-RU');