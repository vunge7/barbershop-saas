import Link from "next/link";
import { periodLabel, shiftPeriod } from "@/lib/format";
import { Icon } from "./icons";
import { iconButtonClass } from "./ui";

/** Navegação entre meses: ‹ Novembro de 2026 › */
export function PeriodNav({ period, basePath, extra = "" }: { period: string; basePath: string; extra?: string }) {
  return (
    <div className="flex items-center gap-1">
      <Link className={iconButtonClass} href={`${basePath}?period=${shiftPeriod(period, -1)}${extra}`} aria-label="Mês anterior">
        <Icon name="chevronLeft" className="size-5" />
      </Link>
      <span className="min-w-36 text-center text-sm font-bold">{periodLabel(period)}</span>
      <Link className={iconButtonClass} href={`${basePath}?period=${shiftPeriod(period, 1)}${extra}`} aria-label="Mês seguinte">
        <Icon name="chevronRight" className="size-5" />
      </Link>
    </div>
  );
}
