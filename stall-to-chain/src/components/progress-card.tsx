"use client";

import { api, type Progress } from "@/lib/api";
import { rub } from "@/lib/format";
import { useGameMutation } from "@/lib/hooks";
import { Meter } from "./meter";

export function ProgressCard({
  progress,
  cash,
}: {
  progress: Progress;
  cash: number;
}) {
  const expand = useGameMutation(
    api.expand,
    (p) => `Бизнес вырос: теперь это «${p.stageTitle}»`,
  );
  const next = progress.next;

  if (!next) {
    return (
      <section className="card">
        <h2 className="font-semibold">Сеть построена</h2>
        <p className="text-sm text-stone-500">
          Открыто максимальное число точек.
        </p>
      </section>
    );
  }

  const ready = next.blockers.length === 0;

  return (
    <section
      className={`card space-y-3 ${ready ? "border-emerald-400 ring-2 ring-emerald-100" : ""}`}
    >
      <div>
        <p className="text-xs uppercase tracking-wide text-stone-500">
          Следующий шаг
        </p>
        <h2 className="font-semibold">{next.title}</h2>
      </div>

      <div className="space-y-1 text-sm">
        <div className="flex justify-between">
          <span>Выручка за всё время</span>
          <span>
            {rub(progress.revenue)} / {rub(next.requiredRevenue)}
          </span>
        </div>
        <Meter value={progress.revenue} max={next.requiredRevenue} />
      </div>
      <div className="space-y-1 text-sm">
        <div className="flex justify-between">
          <span>Деньги в кассе</span>
          <span>
            {rub(cash)} / {rub(next.cost)}
          </span>
        </div>
        <Meter value={cash} max={next.cost} tone="bg-amber-400" />
      </div>

      <div>
        <p className="text-sm font-medium">Что откроется:</p>
        <ul className="list-inside list-disc text-sm text-stone-600">
          {next.unlocks.map((unlock) => (
            <li key={unlock}>{unlock}</li>
          ))}
        </ul>
      </div>

      {!ready && (
        <p className="text-xs text-stone-500">
          Не хватает:{" "}
          {[
            progress.revenue < next.requiredRevenue &&
              `выручки ${rub(next.requiredRevenue - progress.revenue)}`,
            cash < next.cost && `денег в кассе ${rub(next.cost - cash)}`,
          ]
            .filter(Boolean)
            .join(", ")}
        </p>
      )}

      <button
        className="btn w-full bg-emerald-600 text-white hover:bg-emerald-700"
        disabled={!ready || expand.isPending}
        onClick={() => expand.mutate()}
      >
        {ready ? `${next.title} за ${rub(next.cost)}` : "Пока недоступно"}
      </button>
    </section>
  );
}
