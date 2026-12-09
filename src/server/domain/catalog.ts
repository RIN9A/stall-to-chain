import { Stage } from "./stages";

export type CatalogItem = {
  name: string;
  buyPrice: number;
  sellPrice: number;
  popularity: number;  //насколько часто покупатели выбирают товар
  unlockStage: Stage;
}

export const CATALOG: CatalogItem[] = [
  { name: 'Вода', buyPrice: 30, sellPrice: 50, popularity: 3, unlockStage: 'stall' },
  { name: 'Чипсы', buyPrice: 60, sellPrice: 100, popularity: 2, unlockStage: 'stall' },
  { name: 'Шоколад', buyPrice: 50, sellPrice: 90, popularity: 2, unlockStage: 'stall' },
  { name: 'Жвачка', buyPrice: 20, sellPrice: 40, popularity: 1, unlockStage: 'stall' },
  { name: 'Хлеб', buyPrice: 35, sellPrice: 55, popularity: 3, unlockStage: 'shop' },
  { name: 'Молоко', buyPrice: 60, sellPrice: 95, popularity: 3, unlockStage: 'shop' },
  { name: 'Кофе', buyPrice: 120, sellPrice: 200, popularity: 1.5, unlockStage: 'shop' },
  { name: 'Мороженое', buyPrice: 70, sellPrice: 120, popularity: 1.5, unlockStage: 'shop' },
];