import Link from "next/link";
import { periodLabel, shiftPeriod } from "@/lib/format";
import { buttonClass } from "./ui";

/** Navegação entre meses: ‹ Novembro de 2026 › */
export function PeriodNav({ period, basePath, extra = "" }: { period: string; basePath: string; extra?: string }) {
  return (
    <div className="flex items-center gap-1">
      <Link className={buttonClass("ghost")} href={`${basePath}?period=${shiftPeriod(period, -1)}${extra}`} aria-label="Mês anterior">
        ‹
      </Link>
      <span className="min-w-36 text-center text-sm font-medium">{periodLabel(period)}</span>
      <Link className={buttonClass("ghost")} href={`${basePath}?period=${shiftPeriod(period, 1)}${extra}`} aria-label="Mês seguinte">
        ›
      </Link>
    </div>
  );
}
