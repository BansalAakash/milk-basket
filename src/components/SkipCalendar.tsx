"use client";

import { useOptimistic, useTransition } from "react";
import { toggleSkipDate } from "@/lib/actions";
import { toDateKey, addDays } from "@/lib/format";

export function SkipCalendar({
  subscriptionId,
  startDate,
  initialSkips,
}: {
  subscriptionId: string;
  startDate: string;
  initialSkips: string[];
}) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const start = new Date(startDate);
  start.setUTCHours(0, 0, 0, 0);
  const base = start > today ? start : today;
  const days = Array.from({ length: 30 }, (_, i) => addDays(base, i));

  const [, startTransition] = useTransition();
  const [optimisticSkips, applyOptimistic] = useOptimistic<string[], string>(
    initialSkips,
    (state, dateKey) =>
      state.includes(dateKey)
        ? state.filter((d) => d !== dateKey)
        : [...state, dateKey]
  );

  function toggle(dateKey: string) {
    startTransition(async () => {
      applyOptimistic(dateKey);
      const fd = new FormData();
      fd.set("subscriptionId", subscriptionId);
      fd.set("date", dateKey);
      await toggleSkipDate(fd);
    });
  }

  const skipSet = new Set(optimisticSkips);

  return (
    <div className="grid grid-cols-5 sm:grid-cols-7 gap-2">
      {days.map((d, i) => {
        const key = toDateKey(d);
        const skipped = skipSet.has(key);
        return (
          <button
            key={key}
            type="button"
            onClick={() => toggle(key)}
            style={{ animationDelay: `${i * 12}ms` }}
            className={`group relative w-full rounded-xl border px-1 py-2.5 text-xs flex flex-col items-center animate-[slide-up_0.45s_cubic-bezier(0.22,1,0.36,1)_both] ${
              skipped
                ? "bg-zinc-100 dark:bg-purple-950/40 border-zinc-200 dark:border-purple-900/40 text-zinc-400 dark:text-purple-300/40"
                : "bg-white dark:bg-[#1a112c] border-zinc-200 dark:border-purple-900/50 hover:border-sky-400 dark:hover:border-purple-400 hover:shadow-md hover:-translate-y-0.5"
            }`}
            title={skipped ? "Skipped — click to deliver" : "Click to skip"}
          >
            <span className="text-[10px] uppercase tracking-wide">
              {d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })}
            </span>
            <span className={`text-base font-semibold mt-0.5 ${skipped ? "line-through" : ""}`}>
              {d.getUTCDate()}
            </span>
            <span
              className={`absolute inset-x-2 bottom-1 h-0.5 rounded-full ${
                skipped ? "bg-zinc-300 dark:bg-purple-900/70" : "bg-sky-400 dark:bg-purple-400 opacity-0 group-hover:opacity-100"
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
