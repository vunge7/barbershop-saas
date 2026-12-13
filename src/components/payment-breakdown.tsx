import { Card } from "@/components/ui";
import { formatKz, PAYMENT_LABELS } from "@/lib/format";
import type { PaymentSummary } from "@/lib/types";

/** Quanto entrou por cada método de pagamento; os métodos sem entradas aparecem a zero */
export function PaymentBreakdown({ title, summary }: { title: string; summary: PaymentSummary }) {
  return (
    <Card title={title}>
      <dl className="divide-y divide-line text-sm">
        {Object.entries(PAYMENT_LABELS).map(([method, label]) => {
          const row = summary.rows.find((r) => r.paymentMethod === method);
          return (
            <div key={method} className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
              <dt>
                <span className="block font-semibold">{label}</span>
                <span className="text-xs text-muted">
                  {row?.visits ?? 0} {row?.visits === 1 ? "atendimento" : "atendimentos"}
                </span>
              </dt>
              <dd className="font-bold tabular-nums">{formatKz(row?.total ?? 0)}</dd>
            </div>
          );
        })}
      </dl>
    </Card>
  );
}
