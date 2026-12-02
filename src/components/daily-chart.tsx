"use client";

import { useState } from "react";

const HEIGHT = 120;

const label = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** Top of the scale: a round number just above the highest value, with a whole number at half height. */
function niceMax(max: number): number {
  if (max <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(max));
  return (power >= 10 ? [1, 1.5, 2, 3, 4, 5, 6, 8, 10] : [1, 2, 4, 6, 8, 10]).map((m) => m * power).find((v) => v >= max)!;
}

/** Columns for one daily count, with the value on hover, tap or focus, and a table of every value. */
export default function DailyChart({ title, unit, days, values }: { title: string; unit: string; days: string[]; values: number[] }) {
  const [active, setActive] = useState<number | null>(null);
  const top = niceMax(Math.max(...values));
  const total = values.reduce((a, b) => a + b, 0);
  const shown = active ?? -1;

  return (
    <figure>
      <figcaption className="flex min-h-10 flex-wrap items-baseline justify-between gap-x-4">
        <span className="font-semibold">{title}</span>
        <span className="text-sm text-neutral-500" aria-live="polite">
          {shown >= 0 ? (
            <>
              <strong className="text-neutral-900 tabular-nums dark:text-neutral-100">
                {values[shown].toLocaleString("en")}
              </strong>{" "}
              on {label(days[shown])}
            </>
          ) : (
            <>
              <strong className="text-neutral-900 tabular-nums dark:text-neutral-100">{total.toLocaleString("en")}</strong> in
              total
            </>
          )}
        </span>
      </figcaption>
      <div className="mt-2 flex gap-2 text-xs text-neutral-500">
        <div className="flex w-8 shrink-0 flex-col justify-between text-right tabular-nums" style={{ height: HEIGHT }} aria-hidden>
          <span className="-mt-2">{top.toLocaleString("en", { notation: top >= 10_000 ? "compact" : "standard" })}</span>
          <span>{(top / 2).toLocaleString("en", { notation: top >= 10_000 ? "compact" : "standard" })}</span>
          <span className="-mb-2">0</span>
        </div>
        <div
          className="relative flex min-w-0 flex-1 border-b border-neutral-300 dark:border-neutral-700"
          style={{ height: HEIGHT }}
          onPointerLeave={() => setActive(null)}
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-neutral-200 dark:border-neutral-800" />
          <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-neutral-200 dark:border-neutral-800" />
          {values.map((value, i) => (
            <button
              key={days[i]}
              type="button"
              tabIndex={-1}
              className="relative flex h-full min-w-0 flex-1 items-end justify-center px-px"
              aria-label={`${label(days[i])}: ${value} ${unit}`}
              onPointerEnter={() => setActive(i)}
              onPointerDown={() => setActive(i)}
            >
              <span
                className={`block w-full max-w-6 rounded-t bg-[#7c3aed] dark:bg-[#8b5cf6] ${active !== null && active !== i ? "opacity-50" : ""}`}
                style={{ height: value === 0 ? 0 : Math.max(2, (value / top) * HEIGHT) }}
              />
            </button>
          ))}
        </div>
      </div>
      <div className="mt-1 flex justify-between pl-10 text-xs text-neutral-500" aria-hidden>
        <span>{label(days[0])}</span>
        <span>{label(days[days.length - 1])}</span>
      </div>
      <details className="mt-2 text-xs text-neutral-500">
        <summary className="inline-block cursor-pointer py-1">Show as table</summary>
        <div className="mt-1 max-h-48 overflow-y-auto">
          <table className="w-full">
            <thead className="sr-only">
              <tr>
                <th>Day</th>
                <th>{title}</th>
              </tr>
            </thead>
            <tbody>
              {days
                .map((day, i) => (
                  <tr key={day}>
                    <td className="py-0.5">{label(day)}</td>
                    <td className="py-0.5 text-right tabular-nums">{values[i].toLocaleString("en")}</td>
                  </tr>
                ))
                .reverse()}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
