import clsx from "clsx";
import { ActionForm } from "@/components/action-form";
import { PaymentBreakdown } from "@/components/payment-breakdown";
import { PeriodNav } from "@/components/period-nav";
import { SubmitButton } from "@/components/submit-button";
import { Alert, Badge, CashRow, Card, EmptyState, Highlight, PageHeader, Stat } from "@/components/ui";
import { ApiError, query } from "@/lib/api";
import {
  currentPeriod,
  ENVELOPE_LABELS,
  formatDateTime,
  formatKz,
  formatPercent,
  isPeriod,
  periodEnd,
  periodLabel,
  STATUS_LABELS,
} from "@/lib/format";
import { hasRole, requireSession } from "@/lib/session";
import type { CashReport, Closing, ClosingLine, Partner, PaymentSummary, VisitSummary } from "@/lib/types";
import { approveClosing, calculateClosing, payLine, submitClosing } from "./actions";

const DESTINATION_LABELS: Record<string, string> = {
  PROFESSIONALS: "Profissional",
  SALARIES: "Envelope",
  PARTNER: "Sócio",
  EXPENSES: "Envelope",
  RENT: "Envelope",
};

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const session = await requireSession(["PARTNER", "MANAGER"]);
  const { period: raw } = await searchParams;
  const period = isPeriod(raw) ? raw : currentPeriod();
  const isPartner = hasRole(session, "PARTNER");

  // Tudo em paralelo: o erro da API no fecho mostra-se na página, os outros erros sobem
  const [{ closing, error }, summary, myPartner, cash, payments] = await Promise.all([
    query<Closing>(`/closings/${period}`).then(
      (closing): { closing: Closing | null; error: string | null } => ({ closing, error: null }),
      (e) => {
        if (!(e instanceof ApiError)) throw e;
        return { closing: null, error: e.message };
      },
    ),
    query<VisitSummary>(`/visits/summary?period=${period}`),
    isPartner ? query<Partner>("/partners/me").catch(() => null) : Promise.resolve(null),
    query<CashReport>(`/reports/cash?period=${period}`).catch(() => null),
    query<PaymentSummary>(`/visits/by-payment-method?from=${period}-01&to=${periodEnd(period)}`),
  ]);

  const status = closing?.status;
  const ended = period < currentPeriod();
  const alreadyApproved = !!myPartner && !!closing?.approvals.some((a) => a.partnerId === myPartner.id);
  const hidden = <input type="hidden" name="period" value={period} />;
  const salaries = closing?.salaries ?? [];
  const salariesEnvelope = closing?.envelopes.find((e) => e.envelope === "SALARIES");
  // Linhas que vão para um envelope (não se pagam a ninguém)
  const toEnvelope = (l: ClosingLine) => l.destination === "EXPENSES" || l.destination === "RENT" || l.destination === "SALARIES";
  const payButton = (l: ClosingLine) =>
    l.paidAt ? (
      <Badge tone="success">Pago</Badge>
    ) : (
      <ActionForm action={payLine}>
        {hidden}
        <input type="hidden" name="lineId" value={l.id} />
        <SubmitButton variant="secondary" size="sm" pendingText="…">
          Marcar pago
        </SubmitButton>
      </ActionForm>
    );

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

      <Highlight label="Receita do mês" value={formatKz(closing?.revenue ?? summary.total ?? 0)}>
        <span className="text-sm text-white/70">{summary.rows.reduce((n, r) => n + r.visits, 0)} atendimentos</span>
      </Highlight>

      <PaymentBreakdown title="Entradas por método de pagamento" summary={payments} />

      <div className="grid grid-cols-2 gap-3">
        {closing?.envelopes.map((e) => (
          <Stat key={e.envelope} label={`Envelope ${ENVELOPE_LABELS[e.envelope]}`} value={formatKz(e.balance)} tone={e.negative ? "danger" : undefined} />
        ))}
      </div>

      {cash && (
        <Card title={ended ? `Saldo em caixa no fim de ${periodLabel(period)}` : "Saldo em caixa"}>
          <div className={clsx("text-[28px] leading-none font-extrabold tracking-tight tabular-nums", Number(cash.cash) < 0 && "text-red-600 dark:text-red-400")}>
            {formatKz(cash.cash)}
          </div>
          <p className="mt-1 text-xs text-muted">Acumulado desde o início: o dinheiro que devia existir na gaveta e no banco.</p>
          <dl className="mt-3 flex flex-col gap-1 text-sm tabular-nums">
            <CashRow label="Receita" value={cash.revenue} />
            <CashRow label="− Despesas pagas" value={cash.expenses} />
            <CashRow label="− Adiantamentos" value={cash.advances} />
            <CashRow label="− Pagamentos a sócios e profissionais" value={cash.paidToPeople} />
            {Number(cash.loans) > 0 && <CashRow label="+ Empréstimos recebidos" value={cash.loans} />}
            {Number(cash.loanRepayments) > 0 && <CashRow label="− Reembolsos de empréstimos" value={cash.loanRepayments} />}
          </dl>
          <div className="mt-3 border-t border-line pt-3">
            <div className="mb-1 text-xs font-semibold text-muted">Dos quais</div>
            <dl className="flex flex-col gap-1 text-sm tabular-nums">
              <CashRow label="Envelopes (despesas, renda e salários)" value={cash.envelopes} strong />
              <CashRow label="A pagar a sócios e profissionais" value={cash.owedToPeople} strong />
            </dl>
            {Number(cash.loansOutstanding) > 0 && (
              <p className="mt-2 text-xs text-muted">Ainda em dívida nos empréstimos: {formatKz(cash.loansOutstanding)}.</p>
            )}
          </div>
        </Card>
      )}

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
            <p className="mb-3 text-sm text-muted">O mês ainda não terminou: os valores são provisórios.</p>
          )}
          {closing.lines.length === 0 ? (
            <EmptyState>Sem linhas.</EmptyState>
          ) : (
            // Lista em vez de tabela: lê-se no telefone sem deslizar para o lado
            <ul className="divide-y divide-line">
              {closing.lines.map((l, index) => (
                <li key={l.id ?? index} className="py-3 first:pt-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold">{l.name}</div>
                      <div className="text-xs text-muted">
                        {DESTINATION_LABELS[l.destination]} · {formatPercent(l.percentage)} de {formatKz(l.baseAmount)}
                      </div>
                    </div>
                    <div className={clsx("text-right font-bold tabular-nums", Number(l.netAmount) < 0 && "text-red-600 dark:text-red-400")}>
                      {formatKz(l.netAmount)}
                    </div>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    <span className="tabular-nums">
                      Bruto {formatKz(l.grossAmount)}
                      {Number(l.advances) ? ` − adiantamentos ${formatKz(l.advances)}` : ""}
                    </span>
                    {status === "CLOSED" && (toEnvelope(l) ? <span>Creditado</span> : payButton(l))}
                  </div>
                </li>
              ))}
              <li className="flex justify-between pt-3 font-bold">
                <span>Total</span>
                <span className="tabular-nums">{formatKz(closing.lines.reduce((s, l) => s + Number(l.grossAmount), 0))}</span>
              </li>
            </ul>
          )}
        </Card>
      )}

      {salaries.length > 0 && (
        <Card title={`Salários de ${periodLabel(period)}`}>
          {/* O envelope recebe a parte dos salários e paga os salários do mês; o que sobra fica lá */}
          {salariesEnvelope && (
            <dl className="mb-3 flex flex-col gap-1 border-b border-line pb-3 text-sm tabular-nums">
              {Number(salariesEnvelope.openingBalance) !== 0 && <CashRow label="Saldo do mês anterior" value={salariesEnvelope.openingBalance} />}
              <CashRow label="+ Parte dos salários" value={salariesEnvelope.ins} />
              <CashRow label="− Salários do mês" value={salariesEnvelope.outs} />
              <CashRow label="Fica no envelope" value={salariesEnvelope.balance} strong />
            </dl>
          )}
          <ul className="divide-y divide-line">
            {salaries.map((l, index) => (
              <li key={l.id ?? index} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold">{l.name}</div>
                    <div className="text-xs text-muted tabular-nums">
                      Salário {formatKz(l.grossAmount)}
                      {Number(l.advances) ? ` − adiantamentos ${formatKz(l.advances)}` : ""}
                    </div>
                  </div>
                  <div className={clsx("text-right font-bold tabular-nums", Number(l.netAmount) < 0 && "text-red-600 dark:text-red-400")}>
                    {formatKz(l.netAmount)}
                  </div>
                </div>
                {status === "CLOSED" && <div className="mt-1 flex justify-end">{payButton(l)}</div>}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {closing && !closing.provisional && (
        <Card title="Aprovação dos sócios">
          <ul className="flex flex-col gap-1 text-sm">
            {closing.approvals.map((a) => (
              <li key={a.partnerId} className="flex items-center gap-2">
                <Badge tone="success">Aprovou</Badge> {a.name} <span className="text-muted">· {formatDateTime(a.approvedAt)}</span>
              </li>
            ))}
            {closing.pendingApprovals.map((p) => (
              <li key={p.partnerId} className="flex items-center gap-2">
                <Badge tone="warning">Pendente</Badge> {p.name}
              </li>
            ))}
          </ul>
          {status === "OPEN" && <p className="mt-2 text-sm text-muted">Submeta o fecho para os sócios aprovarem.</p>}
          {closing.closedAt && <p className="mt-2 text-sm text-muted">Fechado em {formatDateTime(closing.closedAt)}.</p>}
        </Card>
      )}

      <Card title="Produção por profissional">
        {summary.rows.length === 0 ? (
          <EmptyState>Sem atendimentos neste mês.</EmptyState>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {summary.rows.map((r) => (
              <li key={r.professionalId} className="flex justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <span>
                  <span className="block font-semibold">{r.professionalName}</span>
                  <span className="text-muted">{r.visits} atendimento(s)</span>
                </span>
                <span className="text-right tabular-nums">
                  <span className="block font-semibold">{formatKz(r.total)}</span>
                  <span className="text-muted">
                    {r.salaried ? "assalariado" : `parte (${formatPercent(r.rate ?? summary.professionalsRate)}): ${formatKz(r.estimatedShare)}`}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
