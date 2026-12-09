"use client";

import { useState } from "react";
import { ActivityFeed } from "@/components/activity";
import { DayControls } from "@/components/day-controls";
import { KpiBar } from "@/components/kpi-bar";
import { ProgressCard } from "@/components/progress-card";
import { ResetButton } from "@/components/reset-button";
import { StockPanel } from "@/components/stock-panel";
import { StoreTabs } from "@/components/store-tabs";
import { WithdrawForm } from "@/components/withdraw-form";
import { useGame } from "@/lib/hooks";
import { StoreScene } from "@/components/store-scene";
import { GameTabs } from "@/components/game-tabs";
import { STAGES } from "@/server/domain/stages";
import { isUnlocked } from "@/server/domain/operations";

export default function Home() {
  const { data: game, isPending, error, refetch } = useGame();
  const [storeId, setStoreId] = useState<number | null>(null);

  if (isPending) {
    return (
      <p className="grid min-h-screen place-items-center text-stone-500">
        Открываем ларёк...
      </p>
    );
  }

  if (error) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="card space-y-3 text-center">
          <p>Не удалось загрузить игру: {error.message}</p>
          <button
            className="btn bg-stone-800 text-white"
            onClick={() => refetch()}
          >
            Повторить
          </button>
        </div>
      </div>
    );
  }

  const store = game.stores.find((s) => s.id === storeId) ?? game.stores[0];

  return (
    <main className="mx-auto max-w-7xl space-y-4 p-4 sm:p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">От ларька до торговой сети</h1>
        <ResetButton />
      </div>

      <KpiBar game={game} />

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <section className="space-y-4">
          <StoreTabs
            stores={game.stores}
            activeId={store.id}
            onSelect={setStoreId}
          />
          <StoreScene
            store={store}
            stage={game.stage}
            maxStock={game.maxStock}
          />
          <StockPanel store={store} maxStock={game.maxStock} />
          <GameTabs game={game} />
        </section>

        <aside className="space-y-4 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:self-start lg:overflow-y-auto">
          <DayControls
            day={game.day}
            cash={game.cash}
            rent={game.rentPerDay * game.stores.length}
            hasAutomation={isUnlocked("shop", game.stage)}
          />{" "}
          <ActivityFeed />
          <ProgressCard progress={game.progress} cash={game.cash} />
          <WithdrawForm cash={game.cash} />
        </aside>
      </div>
    </main>
  );
}
