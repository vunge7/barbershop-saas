import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { PeriodNav } from "@/components/period-nav";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Card, EmptyState, Field, Highlight, PageHeader, Stat, inputClass, pillClass } from "@/components/ui";
import { query } from "@/lib/api";
import { currentPeriod, ENVELOPE_LABELS, formatDate, formatKz, isPeriod, periodLabel, today } from "@/lib/format";
import { requireSession } from "@/lib/session";
import type { Advance, CashReport, EnvelopeBalance, Loan, Partner, Professional } from "@/lib/types";
import { createAdvance, createLoan, deleteAdvance, deleteLoan, deleteRepayment, repayLoan } from "./actions";

// Empréstimos (reforço do caixa) e adiantamentos a sócios e profissionais, em separadores próprios
const TABS = [
  { id: "loans", label: "Empréstimos" },
  { id: "advances", label: "Adiantamentos" },
] as const;

type Tab = (typeof TABS)[number]["id"];

export default async function CashPage({ searchParams }: PageProps<"/cash">) {
  await requireSession(["PARTNER", "MANAGER"]);
  const { period: raw, tab: rawTab } = await searchParams;
  const period = isPeriod(raw) ? raw : currentPeriod();
  const tab: Tab = TABS.find((t) => t.id === rawTab)?.id ?? "loans";

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Caixa"
        subtitle="Empréstimos para reforço do caixa e adiantamentos"
        actions={tab === "advances" ? <PeriodNav period={period} basePath="/cash" extra="&tab=advances" /> : undefined}
      />

      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" aria-label="Secções">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/cash?period=${period}&tab=${t.id}`}
            aria-current={t.id === tab ? "page" : undefined}
            className={pillClass(t.id === tab)}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "loans" ? <Loans /> : <Advances period={period} />}
    </div>
  );
}

async function Loans() {
  const period = currentPeriod();
  const [loans, partners, envelopes, cash] = await Promise.all([
    query<Loan[]>("/loans"),
    query<Partner[]>("/partners"),
    query<EnvelopeBalance[]>(`/envelopes?period=${period}`),
    query<CashReport>(`/reports/cash?period=${period}`),
  ]);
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
        <ActionForm action={repayLoan} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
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
          <SubmitButton variant="secondary">Registar reembolso</SubmitButton>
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
