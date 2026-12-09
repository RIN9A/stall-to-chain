import { Random } from "./random";

export type Offer = {productId: number; popularity: number};
export type Customer = {productId: number; want: number};

export function customersForDay(base: number, random: Random) {
    return Math.round(base * (0.8 + random() * 0.4));
}

// Чем выше popularity, тем чаще выбирают товар
export function pickProduct(offers: Offer[], random: Random) {
  const total = offers.reduce((sum, offer) => sum + offer.popularity, 0);
  let roll = random() * total;

  for (const offer of offers) {
    roll -= offer.popularity;
    if (roll < 0) return offer.productId;
  }
  return offers[offers.length - 1].productId;
}

export function generateCustomers(offers: Offer[], count: number, random: Random): Customer[] {
  return Array.from({ length: count }, () => ({
    productId: pickProduct(offers, random),
    want: 1 + Math.floor(random() * 3), // 1–3 шт.
  }));
}

export function serveCustomer(want: number, stock: number) {
  const sold = Math.min(want, stock);
  return { sold, lost: want - sold };
}