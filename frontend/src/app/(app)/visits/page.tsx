import Link from "next/link";
import { Badge, Card, EmptyState, PageHeader, Stat, buttonClass, inputClass } from "@/components/ui";
import { api } from "@/lib/api";
import { formatKz, formatTime, isDate, PAYMENT_LABELS, today } from "@/lib/format";
import { hasRole, requireSession } from "@/lib/session";
import type { Visit } from "@/lib/types";
import { VoidVisit } from "./void-visit";

export default async function VisitsPage({ searchParams }: PageProps<"/visits">) {
  const session = await requireSession(["PARTNER", "MANAGER", "CASHIER"]);
  const { date: rawDate } = await searchParams;
  const date = isDate(rawDate) ? rawDate : today();
  const visits = await api<Visit[]>(`/visits?from=${date}&to=${date}`);
  const completed = visits.filter((v) => v.status === "COMPLETED");
  const total = completed.reduce((sum, v) => sum + Number(v.total), 0);
  const canVoid = hasRole(session, "PARTNER", "MANAGER");

  return (
    <div>
      <PageHeader
        title="Atendimentos"
        actions={
          <div className="flex items-center gap-2">
            <form className="flex items-center gap-2">
              <input type="date" name="date" defaultValue={date} className={inputClass} aria-label="Data" />
              <button className={buttonClass("secondary")}>Ver</button>
            </form>
            <Link href="/visits/new" className={buttonClass()}>
              Novo
            </Link>
          </div>
        }
      />
      <div className="mb-4 grid grid-cols-2 gap-3">
        <Stat label="Atendimentos" value={completed.length} />
        <Stat label="Total do dia" value={formatKz(total)} />
      </div>
      <Card>
        {visits.length === 0 ? (
          <EmptyState>Nenhum atendimento neste dia.</EmptyState>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {visits.map((v) => (
              <li key={v.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums text-sm text-zinc-500">{formatTime(v.visitedAt)}</span>
                    <span className="font-medium">{v.professionalName}</span>
                    {v.status === "VOIDED" && <Badge tone="danger">Anulado</Badge>}
                  </div>
                  <div className="text-sm text-zinc-600 dark:text-zinc-400">
                    {v.items.map((i) => i.serviceName).join(" + ")}
                    {v.customerName && ` · ${v.customerName}`} · {PAYMENT_LABELS[v.paymentMethod]}
                  </div>
                  {v.voidReason && <div className="text-xs text-red-600">Motivo: {v.voidReason}</div>}
                </div>
                <div className="flex items-center gap-2">
                  <span className={v.status === "VOIDED" ? "tabular-nums line-through opacity-60" : "font-semibold tabular-nums"}>
                    {formatKz(v.total)}
                  </span>
                  {canVoid && v.status === "COMPLETED" && <VoidVisit id={v.id} />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
