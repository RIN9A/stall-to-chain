import { describe, expect, it } from "vitest";
import { expansionBlockers, nextExpansion } from "./progression";

describe("расширение", () => {
  it("из ларька — в магазин", () => {
    expect(nextExpansion("stall", 1)).toMatchObject({
      kind: "shop",
      cost: 5_000,
    });
  });

  it("из магазина и сети — новая точка, но не больше трёх", () => {
    expect(nextExpansion("shop", 1)).toMatchObject({
      kind: "store",
      title: "Открыть точку №2",
    });
    expect(nextExpansion("chain", 3)).toBeNull();
  });

  it("объясняет, чего не хватает", () => {
    const shop = nextExpansion("stall", 1)!;
    expect(expansionBlockers(shop, 2_000, 1_000)).toEqual([
      "Нужна выручка 10000 р, сейчас 2000 р",
      "Нужно 5000 р в кассе, сейчас 1000 р",
    ]);
    expect(expansionBlockers(shop, 10_000, 5_000)).toEqual([]);
  });
});
