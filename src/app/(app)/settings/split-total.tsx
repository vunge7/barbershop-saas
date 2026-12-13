"use client";

import clsx from "clsx";
import { useEffect, useRef, useState } from "react";

// Percentagem em centésimas (inteiro), para somar sem erros de vírgula flutuante
function hundredths(value: string): number {
  const match = value.trim().replace(",", ".").match(/^(\d{1,3})(?:\.(\d{1,2}))?$/);
  if (!match) return 0;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

const format = (value: number) => `${(value / 100).toLocaleString("pt-AO", { maximumFractionDigits: 2 })}%`;

/** Soma ao vivo dos campos de percentagem (data-percent) do formulário onde está. */
export function SplitTotal() {
  const ref = useRef<HTMLParagraphElement>(null);
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const update = () =>
      setTotal([...form.querySelectorAll<HTMLInputElement>("input[data-percent]")].reduce((sum, input) => sum + hundredths(input.value), 0));
    // Depois de limpar, os valores por omissão só voltam no fim do evento
    const afterReset = () => setTimeout(update, 0);
    update();
    form.addEventListener("input", update);
    form.addEventListener("reset", afterReset);
    return () => {
      form.removeEventListener("input", update);
      form.removeEventListener("reset", afterReset);
    };
  }, []);

  const missing = total === null ? 0 : 10000 - total;
  return (
    <p ref={ref} className="flex items-center justify-between rounded-2xl bg-field px-3 py-2 text-sm" aria-live="polite">
      <span className="font-semibold">Total</span>
      {total !== null && (
        <span className={clsx("font-bold tabular-nums", missing === 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>
          {format(total)}
          {missing > 0 && <span className="font-normal"> · faltam {format(missing)}</span>}
          {missing < 0 && <span className="font-normal"> · sobram {format(-missing)}</span>}
        </span>
      )}
    </p>
  );
}
