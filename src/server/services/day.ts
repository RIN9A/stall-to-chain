import type { DB } from "@/server/db/client";
import * as repo from "@/server/db/repo";
import {
  customersForDay,
  generateCustomers,
  serveCustomer,
} from "@/server/domain/customers";
import { isUnlocked } from "@/server/domain/operations";
import type { Random } from "@/server/domain/random";
import { STAGES } from "@/server/domain/stages";
import { sellProduct } from "./operations";
import { updateForecasts } from "./adaptation";
import { runAutomation } from "./automation";
import { DomainError } from "../domain/errors";

export type StoreDayReport = {
  storeId: number;
  customers: number;
  served: number;
  partial: number;
  leftEmpty: number;
  sold: number;
  lost: number;
  revenue: number;
  rent: number;
};

function chargeRent(db: DB, storeId: number, rent: number) {
  const { day, cash } = repo.getState(db);
  repo.updateCash(db, -rent);
  repo.insertOperation(db, {
    day,
    type: "rent",
    storeId,
    productId: null,
    qty: 0,
    unitPrice: rent,
    amount: -rent,
    stockAfter: null,
    cashAfter: cash - rent,
    source: "simulation",
  });
}

function runStoreDay(
  db: DB,
  storeId: number,
  state: repo.GameState,
  random: Random,
): StoreDayReport {
  const stage = STAGES[state.stage];
  chargeRent(db, storeId, stage.rentPerDay);

  const items = repo
    .listStock(db, storeId)
    .filter((item) => isUnlocked(item.unlockStage, state.stage));
  const stock = new Map(items.map((item) => [item.productId, item.qty]));
  const demand = new Map(
    items.map((item) => [item.productId, { demand: 0, sold: 0 }]),
  );
  const customers = generateCustomers(
    items,
    customersForDay(stage.customersPerDay, random),
    random,
  );
  const visits = { served: 0, partial: 0, leftEmpty: 0 };

  let revenue = 0;
  for (const customer of customers) {
    const { sold, lost } = serveCustomer(
      customer.want,
      stock.get(customer.productId)!,
    );
    if (lost === 0) visits.served++;
    else if (sold > 0) visits.partial++;
    else visits.leftEmpty++;
    const stat = demand.get(customer.productId)!;
    stat.demand += customer.want;
    stat.sold += sold;
    if (sold === 0) continue;

    const sale = sellProduct(db, {
      storeId,
      productId: customer.productId,
      qty: sold,
      source: "simulation",
    });
    stock.set(customer.productId, sale.stockAfter);
    revenue += sale.cashDelta;
  }

  let sold = 0;
  let lost = 0;
  for (const [productId, stat] of demand) {
    repo.insertDemand(db, { day: state.day, storeId, productId, ...stat });
    sold += stat.sold;
    lost += stat.demand - stat.sold;
  }

  const report = {
    storeId,
    customers: customers.length,
    ...visits,
    sold,
    lost,
    revenue,
    rent: stage.rentPerDay,
  };
  repo.insertDayReport(db, { day: state.day, ...report });
  return report;
}
export function runDay(db: DB, random: Random = Math.random) {
  return db.transaction(() => {
    const state = repo.getState(db);
    const stores = repo.listStores(db);

    const rent = STAGES[state.stage].rentPerDay * stores.length;
    if (state.cash < rent) {
      throw new DomainError(
        `Не хватает денег на аренду: нужно ${rent} ₽, в кассе ${state.cash} ₽`,
      );
    }

    const reports = stores.map((store) =>
      runStoreDay(db, store.id, state, random),
    );
    const automation = runAutomation(db);
    updateForecasts(db, state.day);
    repo.incrementDay(db);
    return { day: state.day, stores: reports, automation };
  })();
}

export function simulateDays(
  db: DB,
  count: number,
  random: Random = Math.random,
) {
  return db.transaction(() => {
    const days: ReturnType<typeof runDay>[] = [];
    let stopReason: string | null = null;

    for (let i = 0; i < count; i++) {
      try {
        days.push(runDay(db, random));
      } catch (e) {
        if (!(e instanceof DomainError)) throw e;
        stopReason = e.message;
        break;
      }
    }
    if (days.length === 0) throw new DomainError(stopReason!);

    const reports = days.flatMap((day) => day.stores);

    const sum = (key: keyof Omit<StoreDayReport, "storeId">) =>
      reports.reduce((total, r) => total + r[key], 0);

    return {
      fromDay: days[0].day,
      toDay: days[days.length - 1].day,
      customers: sum("customers"),
      sold: sum("sold"),
      lost: sum("lost"),
      revenue: sum("revenue"),
      rent: sum("rent"),
      autoOrders: days.reduce(
        (n, day) =>
          n + day.automation.filter((e) => e.status === "ordered").length,
        0,
      ),
      stopReason,
      days,
    };
  })();
}
