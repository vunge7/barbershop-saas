import clsx from "clsx";
import { ActionForm } from "@/components/action-form";
import { PeriodNav } from "@/components/period-nav";
import { SubmitButton } from "@/components/submit-button";
import { Alert, Badge, Card, EmptyState, PageHeader, Stat } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import {
  currentPeriod,
  ENVELOPE_LABELS,
  formatDateTime,
  formatKz,
  formatPercent,
  isPeriod,
  periodLabel,
  STATUS_LABELS,
} from "@/lib/format";
import { hasRole, requireSession } from "@/lib/session";
import type { Closing, Partner, VisitSummary } from "@/lib/types";
import { approveClosing, calculateClosing, payLine, submitClosing } from "./actions";

const DESTINATION_LABELS: Record<string, string> = {
  PROFESSIONALS: "Profissional",
  PARTNER: "Sócio",
  EXPENSES: "Envelope",
  RENT: "Envelope",
};

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const session = await requireSession(["PARTNER", "MANAGER"]);
  const { period: raw } = await searchParams;
  const period = isPeriod(raw) ? raw : currentPeriod();
  const isPartner = hasRole(session, "PARTNER");

  let closing: Closing | null = null;
  let error: string | null = null;
  try {
    closing = await api<Closing>(`/closings/${period}`);
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    error = e.message;
  }
  const [summary, myPartner] = await Promise.all([
    api<VisitSummary>(`/visits/summary?period=${period}`),
    isPartner ? api<Partner>("/partners/me").catch(() => null) : Promise.resolve(null),
  ]);

  const status = closing?.status;
  const ended = period < currentPeriod();
  const alreadyApproved = !!myPartner && !!closing?.approvals.some((a) => a.partnerId === myPartner.id);
  const hidden = <input type="hidden" name="period" value={period} />;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Painel do mês"
        subtitle={
          closing &&
          (closing.provisional ? (
            <Badge tone="warning">Pré-visualização (ainda não calculado)</Badge>
          ) : (
            <Badge tone={status === "CLOSED" ? "success" : status === "PENDING_APPROVAL" ? "warning" : "info"}>
              {STATUS_LABELS[status!]}
            </Badge>
          ))
        }
        actions={<PeriodNav period={period} basePath="/dashboard" />}
      />

      {error && <Alert>{error}</Alert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Receita do mês" value={formatKz(closing?.revenue ?? summary.total ?? 0)} />
        <Stat label="Atendimentos" value={summary.rows.reduce((n, r) => n + r.visits, 0)} />
        {closing?.envelopes.map((e) => (
          <Stat key={e.envelope} label={`Envelope ${ENVELOPE_LABELS[e.envelope]}`} value={formatKz(e.balance)} tone={e.negative ? "danger" : undefined} />
        ))}
      </div>

      {closing && closing.alerts.length > 0 && (
        <div className="flex flex-col gap-2">
          {closing.alerts.map((a) => (
            <Alert key={a} tone="warning">
              {a}
            </Alert>
          ))}
        </div>
      )}

      {closing && (
        <Card
          title={`Divisão de ${periodLabel(period)}`}
          actions={
            <div className="flex flex-wrap gap-2">
              {status !== "CLOSED" && (
                <ActionForm action={calculateClosing}>
                  {hidden}
                  <SubmitButton variant="secondary" pendingText="A calcular…">
                    {closing.provisional ? "Calcular" : "Recalcular"}
                  </SubmitButton>
                </ActionForm>
              )}
              {status !== "CLOSED" && status !== "PENDING_APPROVAL" && ended && (
                <ActionForm action={submitClosing}>
                  {hidden}
                  <SubmitButton pendingText="A submeter…">Submeter para aprovação</SubmitButton>
                </ActionForm>
              )}
              {status === "PENDING_APPROVAL" && isPartner && !alreadyApproved && (
                <ActionForm action={approveClosing}>
                  {hidden}
                  <SubmitButton pendingText="A aprovar…">Aprovar fecho</SubmitButton>
                </ActionForm>
              )}
            </div>
          }
        >
          {!ended && status !== "CLOSED" && (
            <p className="mb-3 text-sm text-zinc-500">O mês ainda não terminou: os valores são provisórios.</p>
          )}
          {closing.lines.length === 0 ? (
            <EmptyState>Sem linhas.</EmptyState>
          ) : (
            <div className="-mx-4 overflow-x-auto px-4">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="text-left text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="py-2">Destino</th>
                    <th className="py-2 text-right">Base</th>
                    <th className="py-2 text-right">%</th>
                    <th className="py-2 text-right">Bruto</th>
                    <th className="py-2 text-right">Adiantamentos</th>
                    <th className="py-2 text-right">Líquido</th>
                    {status === "CLOSED" && <th className="py-2 text-right">Pagamento</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {closing.lines.map((l, index) => (
                    <tr key={l.id ?? index}>
                      <td className="py-2">
                        <div className="font-medium">{l.name}</div>
                        <div className="text-xs text-zinc-500">{DESTINATION_LABELS[l.destination]}</div>
                      </td>
                      <td className="py-2 text-right tabular-nums">{formatKz(l.baseAmount)}</td>
                      <td className="py-2 text-right tabular-nums">{formatPercent(l.percentage)}</td>
                      <td className="py-2 text-right tabular-nums">{formatKz(l.grossAmount)}</td>
                      <td className="py-2 text-right tabular-nums">{Number(l.advances) ? formatKz(l.advances) : "—"}</td>
                      <td className={clsx("py-2 text-right font-semibold tabular-nums", Number(l.netAmount) < 0 && "text-red-600")}>
                        {formatKz(l.netAmount)}
                      </td>
                      {status === "CLOSED" && (
                        <td className="py-2 text-right">
                          {l.destination === "EXPENSES" || l.destination === "RENT" ? (
                            <span className="text-xs text-zinc-500">Creditado</span>
                          ) : l.paidAt ? (
                            <Badge tone="success">Pago</Badge>
                          ) : (
                            <ActionForm action={payLine}>
                              {hidden}
                              <input type="hidden" name="lineId" value={l.id} />
                              <SubmitButton variant="ghost" pendingText="…">
                                Marcar pago
                              </SubmitButton>
                            </ActionForm>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-zinc-300 font-semibold dark:border-zinc-700">
                    <td className="py-2">Total</td>
                    <td />
                    <td />
                    <td className="py-2 text-right tabular-nums">{formatKz(closing.lines.reduce((s, l) => s + Number(l.grossAmount), 0))}</td>
                    <td />
                    <td />
                    {status === "CLOSED" && <td />}
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Card>
      )}

      {closing && !closing.provisional && (
        <Card title="Aprovação dos sócios">
          <ul className="flex flex-col gap-1 text-sm">
            {closing.approvals.map((a) => (
              <li key={a.partnerId} className="flex items-center gap-2">
                <Badge tone="success">Aprovou</Badge> {a.name} <span className="text-zinc-500">· {formatDateTime(a.approvedAt)}</span>
              </li>
            ))}
            {closing.pendingApprovals.map((p) => (
              <li key={p.partnerId} className="flex items-center gap-2">
                <Badge tone="warning">Pendente</Badge> {p.name}
              </li>
            ))}
          </ul>
          {status === "OPEN" && <p className="mt-2 text-sm text-zinc-500">Submeta o fecho para os sócios aprovarem.</p>}
          {closing.closedAt && <p className="mt-2 text-sm text-zinc-500">Fechado em {formatDateTime(closing.closedAt)}.</p>}
        </Card>
      )}

      <Card title="Produção por profissional">
        {summary.rows.length === 0 ? (
          <EmptyState>Sem atendimentos neste mês.</EmptyState>
        ) : (
          <ul className="divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
            {summary.rows.map((r) => (
              <li key={r.professionalId} className="flex justify-between py-2">
                <span>
                  {r.professionalName} <span className="text-zinc-500">· {r.visits} atendimento(s)</span>
                </span>
                <span className="tabular-nums">
                  {formatKz(r.total)} <span className="text-zinc-500">→ {formatKz(r.estimatedShare)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
