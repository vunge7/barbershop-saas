import Link from "next/link";
import { AttachReceipt } from "@/components/attach-receipt";
import { Icon } from "@/components/icons";
import { PaymentBreakdown } from "@/components/payment-breakdown";
import { Badge, Card, EmptyState, Highlight, PageHeader, buttonClass, inputClass } from "@/components/ui";
import { query } from "@/lib/api";
import { formatKz, formatTime, isDate, PAYMENT_LABELS, today } from "@/lib/format";
import { hasRole, requireSession } from "@/lib/session";
import type { PaymentSummary, Visit } from "@/lib/types";
import { attachVisitReceipt } from "./actions";
import { VoidVisit } from "./void-visit";

export default async function VisitsPage({ searchParams }: PageProps<"/visits">) {
  const session = await requireSession(["PARTNER", "MANAGER", "CASHIER"]);
  const { date: rawDate } = await searchParams;
  const date = isDate(rawDate) ? rawDate : today();
  const [visits, payments] = await Promise.all([
    query<Visit[]>(`/visits?from=${date}&to=${date}`),
    query<PaymentSummary>(`/visits/by-payment-method?from=${date}&to=${date}`),
  ]);
  const completed = visits.filter((v) => v.status === "COMPLETED");
  const canVoid = hasRole(session, "PARTNER", "MANAGER");

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Atendimentos"
        actions={
          <Link href="/visits/new" className={buttonClass("primary", "sm")}>
            <Icon name="plus" className="size-4" /> Novo
          </Link>
        }
      />
      <form className="flex items-center gap-2">
        <input type="date" name="date" defaultValue={date} className={inputClass} aria-label="Data" />
        <button className={buttonClass("secondary")}>Ver</button>
      </form>
      <Highlight label={date === today() ? "Total de hoje" : "Total do dia"} value={formatKz(payments.total)}>
        <span className="text-sm text-white/70">
          {completed.length} {completed.length === 1 ? "atendimento" : "atendimentos"}
        </span>
      </Highlight>
      <PaymentBreakdown title="Por método de pagamento" summary={payments} />
      <Card>
        {visits.length === 0 ? (
          <EmptyState>Nenhum atendimento neste dia.</EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {visits.map((v) => (
              <li key={v.id} className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted tabular-nums">{formatTime(v.visitedAt)}</span>
                    <span className="font-semibold">{v.professionalName}</span>
                    {v.status === "VOIDED" && <Badge tone="danger">Anulado</Badge>}
                  </div>
                  <div className="text-sm text-muted">
                    {v.items.map((i) => i.serviceName).join(" + ")}
                    {v.customerName && ` · ${v.customerName}`} · {PAYMENT_LABELS[v.paymentMethod]}
                    {v.hasReceipt && (
                      <>
                        {" · "}
                        <a href={`/visits/${v.id}/receipt`} target="_blank" rel="noopener" className="font-semibold text-brand underline-offset-2 hover:underline">
                          Ver comprovativo
                        </a>
                      </>
                    )}
                  </div>
                  {v.createdByName && <div className="text-xs text-muted">Registado por {v.createdByName}</div>}
                  {v.voidReason && <div className="text-xs text-red-600 dark:text-red-400">Motivo: {v.voidReason}</div>}
                </div>
                <div className="flex items-center gap-2">
                  <span className={v.status === "VOIDED" ? "tabular-nums line-through opacity-60" : "font-bold tabular-nums"}>
                    {formatKz(v.total)}
                  </span>
                  {/* Pagamento que não é numerário e ficou sem foto (ex. o envio falhou) */}
                  {v.status === "COMPLETED" && v.paymentMethod !== "CASH" && !v.hasReceipt && (
                    <AttachReceipt id={v.id} action={attachVisitReceipt} />
                  )}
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
