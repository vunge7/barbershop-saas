import clsx from "clsx";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Icon } from "@/components/icons";
import { PaymentBreakdown } from "@/components/payment-breakdown";
import { PeriodNav } from "@/components/period-nav";
import { SubmitButton } from "@/components/submit-button";
import {
  Badge,
  CashRow,
  Card,
  EmptyState,
  Field,
  Highlight,
  iconButtonClass,
  InCashField,
  inputClass,
  PageHeader,
  pillClass,
  Stat,
  buttonClass,
} from "@/components/ui";
import { query } from "@/lib/api";
import {
  CASH_STATUS_LABELS,
  currentPeriod,
  ENVELOPE_LABELS,
  formatDate,
  formatKz,
  formatTime,
  isDate,
  isPeriod,
  PAYMENT_LABELS,
  periodLabel,
  shiftDate,
  today,
} from "@/lib/format";
import { hasRole, requireSession } from "@/lib/session";
import type { Advance, CashDay, CashReport, EnvelopeBalance, Loan, Partner, Professional } from "@/lib/types";
import {
  closeCashDay,
  createAdvance,
  createLoan,
  deleteAdvance,
  deleteLoan,
  deleteRepayment,
  openCashDay,
  repayLoan,
} from "./actions";
import { ReopenDay } from "./reopen-day";

// Caixa do dia (abertura, fecho e resumo), empréstimos para reforço do caixa e adiantamentos, em separadores
const TABS = [
  { id: "day", label: "Dia" },
  { id: "loans", label: "Empréstimos" },
  { id: "advances", label: "Adiantamentos" },
] as const;

type Tab = (typeof TABS)[number]["id"];

const SUBTITLES: Record<Tab, string> = {
  day: "Abertura, fecho e resumo do dia",
  loans: "Empréstimos para reforço do caixa",
  advances: "Adiantamentos a sócios e profissionais",
};

export default async function CashPage({ searchParams }: PageProps<"/cash">) {
  const session = await requireSession(["PARTNER", "MANAGER", "CASHIER"]);
  const { period: rawPeriod, date: rawDate, tab: rawTab } = await searchParams;
  const period = isPeriod(rawPeriod) ? rawPeriod : currentPeriod();
  const date = isDate(rawDate) ? rawDate : today();
  // O caixa (CASHIER) só vê o dia; empréstimos e adiantamentos são do gerente e dos sócios
  const isManager = hasRole(session, "PARTNER", "MANAGER");
  const tabs = isManager ? TABS : TABS.filter((t) => t.id === "day");
  const tab: Tab = tabs.find((t) => t.id === rawTab)?.id ?? "day";
  const hrefOf = (id: Tab) => (id === "day" ? `/cash?tab=day&date=${date}` : `/cash?period=${period}&tab=${id}`);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Caixa"
        subtitle={SUBTITLES[tab]}
        actions={
          tab === "day" ? (
            <DayNav date={date} />
          ) : tab === "advances" ? (
            <PeriodNav period={period} basePath="/cash" extra="&tab=advances" />
          ) : undefined
        }
      />

      {tabs.length > 1 && (
        <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" aria-label="Secções">
          {tabs.map((t) => (
            <Link key={t.id} href={hrefOf(t.id)} aria-current={t.id === tab ? "page" : undefined} className={pillClass(t.id === tab)}>
              {t.label}
            </Link>
          ))}
        </nav>
      )}

      {tab === "day" ? <Day date={date} canReopen={isManager} /> : tab === "loans" ? <Loans /> : <Advances period={period} />}
    </div>
  );
}

/** Navegação entre dias: ‹ 14/12/2026 › (sem passar de hoje) */
function DayNav({ date }: { date: string }) {
  const next = shiftDate(date, 1);
  return (
    <div className="flex items-center gap-1">
      <Link className={iconButtonClass} href={`/cash?tab=day&date=${shiftDate(date, -1)}`} aria-label="Dia anterior">
        <Icon name="chevronLeft" className="size-5" />
      </Link>
      <span className="min-w-28 text-center text-sm font-bold">{date === today() ? "Hoje" : formatDate(date)}</span>
      {next <= today() ? (
        <Link className={iconButtonClass} href={`/cash?tab=day&date=${next}`} aria-label="Dia seguinte">
          <Icon name="chevronRight" className="size-5" />
        </Link>
      ) : (
        <span aria-hidden className={clsx(iconButtonClass, "opacity-40")}>
          <Icon name="chevronRight" className="size-5" />
        </span>
      )}
    </div>
  );
}

async function Day({ date, canReopen }: { date: string; canReopen: boolean }) {
  const day = await query<CashDay>(`/cash-sessions/${date}`);
  const { session, drawer, totals } = day;
  const isToday = date === today();
  const statusTone = day.status === "CLOSED" ? "success" : day.status === "OPEN" ? "info" : "warning";

  return (
    <>
      <form className="flex items-center gap-2">
        <input type="hidden" name="tab" value="day" />
        <input type="date" name="date" defaultValue={date} max={today()} className={inputClass} aria-label="Data" />
        <button className={buttonClass("secondary")}>Ver</button>
      </form>

      <Highlight label={isToday ? "Recebido hoje" : `Recebido em ${formatDate(date)}`} value={formatKz(totals.received)}>
        <div className="flex flex-wrap items-center gap-2 text-sm text-white/70">
          <Badge tone={statusTone}>Caixa {CASH_STATUS_LABELS[day.status].toLowerCase()}</Badge>
          <span>
            {day.visits.length} {day.visits.length === 1 ? "atendimento" : "atendimentos"}
          </span>
        </div>
      </Highlight>

      {day.status === "NOT_OPENED" &&
        (date > today() ? null : (
          <Card title="Abrir caixa">
            <ActionForm action={openCashDay} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <input type="hidden" name="date" value={date} />
              <Field label="Fundo de troco (Kz)" hint="Numerário na gaveta ao abrir. Sugestão: o contado no último fecho.">
                <input name="amount" required inputMode="decimal" defaultValue={day.suggestedFloat} className={inputClass} />
              </Field>
              <SubmitButton>Abrir caixa</SubmitButton>
            </ActionForm>
            <p className="mt-3 text-xs text-muted">Os atendimentos podem ser registados mesmo com o caixa por abrir.</p>
          </Card>
        ))}

      <Card title="Gaveta (numerário)">
        <div className="text-sm text-muted">Esperado na gaveta</div>
        <div className={clsx("text-[28px] leading-none font-extrabold tracking-tight tabular-nums", Number(drawer.expected) < 0 && "text-red-600 dark:text-red-400")}>
          {formatKz(drawer.expected)}
        </div>
        <dl className="mt-3 flex flex-col gap-1 text-sm tabular-nums">
          <CashRow label="Fundo de troco" value={drawer.openingFloat} />
          <CashRow label="+ Atendimentos em numerário" value={drawer.cashRevenue} />
          <CashRow label="− Despesas em numerário" value={drawer.cashExpenses} />
          <CashRow label="− Adiantamentos em numerário" value={drawer.cashAdvances} />
          <CashRow label="+ Empréstimos em numerário" value={drawer.cashLoans} />
          <CashRow label="− Reembolsos em numerário" value={drawer.cashRepayments} />
        </dl>

        {session && (
          <p className="mt-3 text-xs text-muted">
            Aberto{session.openedByName ? ` por ${session.openedByName}` : ""} às {formatTime(session.openedAt)}
            {session.closedAt && (
              <>
                {" · "}Fechado{session.closedByName ? ` por ${session.closedByName}` : ""} às {formatTime(session.closedAt)}
              </>
            )}
          </p>
        )}

        {day.status === "CLOSED" && session && (
          <div className="mt-3 border-t border-line pt-3">
            <dl className="flex flex-col gap-1 text-sm tabular-nums">
              <CashRow label="Esperado no fecho" value={session.expectedCash ?? "0"} />
              <CashRow label="Contado" value={session.countedCash ?? "0"} strong />
            </dl>
            <Difference value={session.difference ?? "0"} />
            {session.closingNotes && <p className="mt-2 text-sm">Observações: {session.closingNotes}</p>}
            {canReopen && (
              <div className="mt-3">
                <ReopenDay date={date} />
              </div>
            )}
          </div>
        )}

        {day.status === "OPEN" && (
          <ActionForm action={closeCashDay} className="mt-3 grid gap-3 border-t border-line pt-3 sm:grid-cols-2">
            <input type="hidden" name="date" value={date} />
            <Field label="Numerário contado (Kz)" hint="Conte o dinheiro da gaveta, incluindo o fundo de troco.">
              <input name="amount" required inputMode="decimal" placeholder="0,00" className={inputClass} />
            </Field>
            <Field label="Observações" hint="Obrigatórias se o contado for diferente do esperado.">
              <input name="notes" maxLength={500} className={inputClass} />
            </Field>
            <div className="sm:col-span-2">
              <SubmitButton className="w-full sm:w-auto" confirm="Fechar o caixa deste dia? Depois de fechado, os registos do dia ficam bloqueados.">
                Fechar caixa
              </SubmitButton>
            </div>
          </ActionForm>
        )}
      </Card>

      <PaymentBreakdown title="Por método de pagamento" summary={day.byPaymentMethod} />

      <Card title="Serviços atendidos" actions={<Total value={totals.received} />}>
        {day.visits.length === 0 ? (
          <EmptyState>Nenhum atendimento neste dia.</EmptyState>
        ) : (
          <>
            <ul className="divide-y divide-line">
              {day.services.map((s) => (
                <li key={s.serviceId} className="flex items-center justify-between gap-2 py-2 first:pt-0">
                  <span>
                    <span className="font-semibold">{s.serviceName}</span>
                    <span className="text-sm text-muted"> × {s.quantity}</span>
                  </span>
                  <span className="font-bold tabular-nums">{formatKz(s.total)}</span>
                </li>
              ))}
            </ul>
            <details className="mt-3 rounded-2xl bg-field px-4 py-2 text-sm">
              <summary className="cursor-pointer py-1 font-semibold">Ver os {day.visits.length} atendimentos</summary>
              <ul className="divide-y divide-line">
                {day.visits.map((v) => (
                  <li key={v.id} className="flex items-start justify-between gap-2 py-2">
                    <span className="min-w-0">
                      <span className="text-muted tabular-nums">{formatTime(v.visitedAt)}</span> <span className="font-semibold">{v.professionalName}</span>
                      <span className="block text-muted">
                        {v.items.map((i) => i.serviceName).join(" + ")} · {PAYMENT_LABELS[v.paymentMethod]}
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">{formatKz(v.total)}</span>
                  </li>
                ))}
              </ul>
            </details>
          </>
        )}
      </Card>

      <Card title="Produção por profissional">
        {day.professionals.length === 0 ? (
          <EmptyState>Sem produção neste dia.</EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {day.professionals.map((p) => (
              <li key={p.professionalId} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <div>
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-sm text-muted">
                    {p.visits} {p.visits === 1 ? "atendimento" : "atendimentos"}
                    {Number(p.advances) > 0 && <> · adiantamento {formatKz(p.advances)}</>}
                  </div>
                </div>
                <span className="font-bold tabular-nums">{formatKz(p.produced)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Stat label="Despesas" value={formatKz(totals.expenses)} />
        <Stat label="Adiantamentos" value={formatKz(totals.advances)} />
        <Stat label="Empréstimos" value={formatKz(totals.loans)} />
        <Stat label="Anulações" value={formatKz(totals.voided)} tone={day.voids.length > 0 ? "danger" : undefined} />
      </div>

      <Card title="Adiantamentos" actions={<Total value={totals.advances} />}>
        {day.advances.length === 0 ? (
          <EmptyState>Sem adiantamentos neste dia.</EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {day.advances.map((a) => (
              <Row key={a.id} title={a.name} detail={a.description} inCash={a.inCash} amount={a.amount} />
            ))}
          </ul>
        )}
      </Card>

      <Card title="Empréstimos e reembolsos">
        {day.loans.length === 0 && day.repayments.length === 0 ? (
          <EmptyState>Sem empréstimos nem reembolsos neste dia.</EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {day.loans.map((l) => (
              <Row key={l.id} title={`Empréstimo de ${l.name}`} detail={[ENVELOPE_LABELS[l.envelope], l.description].filter(Boolean).join(" · ")} inCash={l.inCash} amount={l.amount} sign="+" />
            ))}
            {day.repayments.map((r) => (
              <Row key={r.id} title={`Reembolso a ${r.lenderName}`} detail={r.description} inCash={r.inCash} amount={r.amount} sign="−" />
            ))}
          </ul>
        )}
      </Card>

      <Card title="Despesas" actions={<Total value={totals.expenses} />}>
        {day.expenses.length === 0 ? (
          <EmptyState>Sem despesas neste dia.</EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {day.expenses.map((e) => (
              <Row key={e.id} title={e.description} detail={[e.categoryName, e.createdByName ?? (e.recurringExpenseId ? "gerada automaticamente" : null)].filter(Boolean).join(" · ")} inCash={e.inCash} amount={e.amount} />
            ))}
          </ul>
        )}
      </Card>

      <Card title="Anulações" actions={<Total value={totals.voided} />}>
        {day.voids.length === 0 ? (
          <EmptyState>Sem anulações neste dia.</EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {day.voids.map((v) => (
              <li key={v.id} className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <div className="font-semibold">{v.professionalName}</div>
                  <div className="text-sm text-muted">
                    {v.items.map((i) => i.serviceName).join(" + ")} · {PAYMENT_LABELS[v.paymentMethod]}
                    {formatDate(v.visitedAt) !== formatDate(date) && <> · atendimento de {formatDate(v.visitedAt)}</>}
                  </div>
                  {v.voidReason && <div className="text-xs text-red-600 dark:text-red-400">Motivo: {v.voidReason}</div>}
                  {v.voidedAt && (
                    <div className="text-xs text-muted">
                      Anulado{v.voidedByName ? ` por ${v.voidedByName}` : ""} às {formatTime(v.voidedAt)}
                    </div>
                  )}
                </div>
                <span className="tabular-nums line-through opacity-60">{formatKz(v.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

/** Diferença do fecho: quebra (falta dinheiro), sobra ou certo */
function Difference({ value }: { value: string }) {
  const sign = Math.sign(Number(value));
  return (
    <div className="mt-2 flex items-center justify-between gap-3 text-sm">
      <span className="flex items-center gap-2">
        Diferença
        <Badge tone={sign === 0 ? "success" : "danger"}>{sign === 0 ? "Certo" : sign < 0 ? "Quebra" : "Sobra"}</Badge>
      </span>
      <span className={clsx("font-bold tabular-nums", sign !== 0 && "text-red-600 dark:text-red-400")}>{formatKz(value)}</span>
    </div>
  );
}

function Total({ value }: { value: string }) {
  return <span className="text-sm font-bold tabular-nums">{formatKz(value)}</span>;
}

/** Linha de um movimento do dia, com a marca de numerário */
function Row({ title, detail, inCash, amount, sign }: { title: string; detail?: string | null; inCash: boolean; amount: string; sign?: "+" | "−" }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <div className="font-semibold">{title}</div>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
          {detail && <span>{detail}</span>}
          {inCash && <Badge>Numerário</Badge>}
        </div>
      </div>
      <span className="font-bold tabular-nums">
        {sign ? `${sign} ` : ""}
        {formatKz(amount)}
      </span>
    </li>
  );
}

async function Loans() {
  const period = currentPeriod();
  const [loans, partners, allEnvelopes, cash] = await Promise.all([
    query<Loan[]>("/loans"),
    query<Partner[]>("/partners"),
    query<EnvelopeBalance[]>(`/envelopes?period=${period}`),
    query<CashReport>(`/reports/cash?period=${period}`),
  ]);
  // O envelope dos salários nunca recebe empréstimos
  const envelopes = allEnvelopes.filter((e) => e.envelope !== "SALARIES");
  const outstanding = loans.filter((l) => l.status === "OUTSTANDING");
  const repaid = loans.filter((l) => l.status === "REPAID");
  const balanceOf = (envelope: string) => envelopes.find((e) => e.envelope === envelope)?.balance ?? "0";

  return (
    <>
      <Highlight label="Em dívida nos empréstimos" value={formatKz(cash.loansOutstanding)}>
        <span className="text-sm text-white/70">
          Recebido {formatKz(cash.loans)} · Reembolsado {formatKz(cash.loanRepayments)}
        </span>
      </Highlight>
      <div className="grid grid-cols-2 gap-3">
        {envelopes.map((e) => (
          <Stat
            key={e.envelope}
            label={`Saldo ${ENVELOPE_LABELS[e.envelope].toLowerCase()}`}
            value={formatKz(e.balance)}
            tone={e.negative ? "danger" : undefined}
          />
        ))}
      </div>

      <Card title="Registar empréstimo">
        <ActionForm action={createLoan} className="grid gap-3 sm:grid-cols-2">
          <Field label="Quem empresta">
            <select name="lender" required className={inputClass} defaultValue="other">
              <option value="other">Terceiro (indique o nome)</option>
              {partners
                .filter((p) => p.active)
                .map((p) => (
                  <option key={p.id} value={`partner:${p.id}`}>
                    {p.name} (sócio)
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Nome do credor" hint="Só para terceiros: banco, familiar, etc.">
            <input name="lenderName" maxLength={120} className={inputClass} />
          </Field>
          <Field label="Valor (Kz)">
            <input name="amount" required inputMode="decimal" placeholder="0,00" className={inputClass} />
          </Field>
          <Field label="Data">
            <input name="loanDate" type="date" required defaultValue={today()} className={inputClass} />
          </Field>
          <Field label="Envelope a reforçar">
            <select name="envelope" className={inputClass} defaultValue="EXPENSES">
              <option value="EXPENSES">{ENVELOPE_LABELS.EXPENSES}</option>
              <option value="RENT">{ENVELOPE_LABELS.RENT}</option>
            </select>
          </Field>
          <Field label="Descrição (opcional)">
            <input name="description" maxLength={200} className={inputClass} />
          </Field>
          <InCashField label="Recebido em numerário" hint="Entra na gaveta do caixa do dia." />
          <div className="sm:col-span-2">
            <SubmitButton className="w-full sm:w-auto">Registar empréstimo</SubmitButton>
          </div>
        </ActionForm>
      </Card>

      <Card title="Em dívida">
        {outstanding.length === 0 ? (
          <EmptyState>Sem empréstimos por reembolsar.</EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {outstanding.map((l) => (
              <LoanItem key={l.id} loan={l} available={balanceOf(l.envelope)} />
            ))}
          </ul>
        )}
      </Card>

      {repaid.length > 0 && (
        <Card title="Reembolsados">
          <ul className="divide-y divide-line">
            {repaid.map((l) => (
              <LoanItem key={l.id} loan={l} />
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}

function LoanItem({ loan, available }: { loan: Loan; available?: string }) {
  return (
    <li className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="font-semibold">{loan.name}</div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <span>{formatDate(loan.loanDate)}</span>
            <Badge tone={loan.envelope === "RENT" ? "info" : "neutral"}>{ENVELOPE_LABELS[loan.envelope]}</Badge>
            {loan.inCash && <Badge>Numerário</Badge>}
            {loan.description && <span>· {loan.description}</span>}
          </div>
          <div className="text-sm text-muted tabular-nums">
            Reembolsado {formatKz(loan.repaid)} de {formatKz(loan.amount)}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {loan.status === "REPAID" ? (
            <Badge tone="success">Reembolsado</Badge>
          ) : (
            <span className="font-bold tabular-nums">{formatKz(loan.outstanding)}</span>
          )}
          {loan.repayments.length === 0 && (
            <ActionForm action={deleteLoan}>
              <input type="hidden" name="id" value={loan.id} />
              <SubmitButton variant="ghost" size="sm" pendingText="…">
                Apagar
              </SubmitButton>
            </ActionForm>
          )}
        </div>
      </div>

      {loan.repayments.length > 0 && (
        <ul className="flex flex-col gap-1 rounded-2xl bg-field px-4 py-2 text-sm">
          {loan.repayments.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2">
              <span className="text-muted">
                Reembolso de {formatDate(r.repaymentDate)}
                {r.inCash ? " · numerário" : ""}
                {r.description ? ` · ${r.description}` : ""}
              </span>
              <span className="flex items-center gap-2">
                <span className="font-semibold tabular-nums">{formatKz(r.amount)}</span>
                <ActionForm action={deleteRepayment}>
                  <input type="hidden" name="loanId" value={loan.id} />
                  <input type="hidden" name="id" value={r.id} />
                  <SubmitButton variant="ghost" size="sm" pendingText="…">
                    Apagar
                  </SubmitButton>
                </ActionForm>
              </span>
            </li>
          ))}
        </ul>
      )}

      {loan.status === "OUTSTANDING" && (
        <ActionForm action={repayLoan} className="grid gap-3 sm:grid-cols-2 sm:items-end">
          <input type="hidden" name="loanId" value={loan.id} />
          <Field
            label="Reembolsar (Kz)"
            hint={available !== undefined ? `Disponível no envelope: ${formatKz(available)}` : undefined}
          >
            <input name="amount" required inputMode="decimal" defaultValue={loan.outstanding} className={inputClass} />
          </Field>
          <Field label="Data do reembolso">
            <input name="repaymentDate" type="date" required defaultValue={today()} className={inputClass} />
          </Field>
          <InCashField label="Pago em numerário" hint="Sai da gaveta do caixa do dia." />
          <SubmitButton variant="secondary" className="sm:justify-self-start">
            Registar reembolso
          </SubmitButton>
        </ActionForm>
      )}
    </li>
  );
}

async function Advances({ period }: { period: string }) {
  const [advances, partners, professionals] = await Promise.all([
    query<Advance[]>(`/advances?period=${period}`),
    query<Partner[]>("/partners"),
    query<Professional[]>("/professionals"),
  ]);

  return (
    <>
      <Card title="Registar adiantamento">
        <ActionForm action={createAdvance} className="grid gap-3 sm:grid-cols-2">
          <Field label="Para quem" hint="É descontado no fecho do mês da data indicada.">
            <select name="person" required className={inputClass} defaultValue="">
              <option value="" disabled>
                Escolha…
              </option>
              <optgroup label="Sócios">
                {partners
                  .filter((p) => p.active)
                  .map((p) => (
                    <option key={p.id} value={`partner:${p.id}`}>
                      {p.name}
                    </option>
                  ))}
              </optgroup>
              <optgroup label="Profissionais">
                {professionals
                  .filter((p) => p.active)
                  .map((p) => (
                    <option key={p.id} value={`professional:${p.id}`}>
                      {p.name}
                    </option>
                  ))}
              </optgroup>
            </select>
          </Field>
          <Field label="Valor (Kz)">
            <input name="amount" required inputMode="decimal" placeholder="0,00" className={inputClass} />
          </Field>
          <Field label="Data">
            <input name="advanceDate" type="date" required defaultValue={today()} className={inputClass} />
          </Field>
          <Field label="Descrição (opcional)">
            <input name="description" maxLength={200} className={inputClass} />
          </Field>
          <InCashField label="Pago em numerário" hint="Sai da gaveta do caixa do dia." defaultChecked />
          <div className="sm:col-span-2">
            <SubmitButton className="w-full sm:w-auto">Registar adiantamento</SubmitButton>
          </div>
        </ActionForm>
      </Card>

      <Card title={`Adiantamentos de ${periodLabel(period).toLowerCase()}`}>
        {advances.length === 0 ? (
          <EmptyState>Sem adiantamentos neste mês.</EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {advances.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <div>
                  <div className="font-semibold">{a.name}</div>
                  <div className="text-sm text-muted">
                    {formatDate(a.advanceDate)}
                    {a.inCash ? " · numerário" : ""}
                    {a.description ? ` · ${a.description}` : ""}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold tabular-nums">{formatKz(a.amount)}</span>
                  <ActionForm action={deleteAdvance}>
                    <input type="hidden" name="id" value={a.id} />
                    <SubmitButton variant="ghost" size="sm" pendingText="…">
                      Apagar
                    </SubmitButton>
                  </ActionForm>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
