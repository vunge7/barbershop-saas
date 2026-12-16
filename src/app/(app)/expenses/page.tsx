import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { AttachReceipt } from "@/components/attach-receipt";
import { PeriodNav } from "@/components/period-nav";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Card, EmptyState, Field, Highlight, InCashField, PageHeader, Stat, fileInputClass, inputClass, pillClass } from "@/components/ui";
import { query } from "@/lib/api";
import { currentPeriod, ENVELOPE_LABELS, formatDate, formatKz, isPeriod, periodEnd, periodLabel, today } from "@/lib/format";
import { requireSession } from "@/lib/session";
import type { EnvelopeBalance, Expense, ExpenseCategory } from "@/lib/types";
import { attachExpenseReceipt, createExpense, deleteExpense, payBill } from "./actions";

// Despesas do dia-a-dia (categorias variáveis) e contas fixas (renda, água e luz) em separadores próprios
const TABS = [
  { id: "expenses", label: "Despesas" },
  { id: "bills", label: "Renda e luz" },
] as const;

type Tab = (typeof TABS)[number]["id"];

export default async function ExpensesPage({ searchParams }: PageProps<"/expenses">) {
  await requireSession(["PARTNER", "MANAGER"]);
  const { period: raw, tab: rawTab } = await searchParams;
  const period = isPeriod(raw) ? raw : currentPeriod();
  const tab: Tab = TABS.find((t) => t.id === rawTab)?.id ?? "expenses";
  const [expenses, categories, allEnvelopes] = await Promise.all([
    query<Expense[]>(`/expenses?from=${period}-01&to=${periodEnd(period)}`),
    query<ExpenseCategory[]>("/expense-categories"),
    query<EnvelopeBalance[]>(`/envelopes?period=${period}`),
  ]);
  // O envelope dos salários nunca paga despesas
  const envelopes = allEnvelopes.filter((e) => e.envelope !== "SALARIES");
  const fixedIds = new Set(categories.filter((c) => c.type === "FIXED").map((c) => c.id));
  const bills = expenses.filter((e) => fixedIds.has(e.categoryId));
  const others = expenses.filter((e) => !fixedIds.has(e.categoryId));
  const sum = (list: Expense[]) => list.reduce((total, e) => total + Number(e.amount), 0);
  // Saldo de cada envelope, para mostrar ao lado do valor (a API recusa tirar mais do que isto)
  const available = envelopes
    .map((e) => `${ENVELOPE_LABELS[e.envelope].toLowerCase()} ${formatKz(Math.max(0, Number(e.balance)))}`)
    .join(" · ");

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Despesas" actions={<PeriodNav period={period} basePath="/expenses" extra={`&tab=${tab}`} />} />

      <Highlight label="Despesas do mês" value={formatKz(sum(expenses))}>
        <span className="text-sm text-white/70">
          Renda e luz {formatKz(sum(bills))} · Outras {formatKz(sum(others))}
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

      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" aria-label="Secções">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/expenses?period=${period}&tab=${t.id}`}
            aria-current={t.id === tab ? "page" : undefined}
            className={pillClass(t.id === tab)}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "expenses" ? (
        <OtherExpenses categories={categories.filter((c) => c.type === "VARIABLE")} expenses={others} available={available} />
      ) : (
        <Bills period={period} categories={categories.filter((c) => c.type === "FIXED")} expenses={bills} available={available} />
      )}
    </div>
  );
}

function OtherExpenses({ categories, expenses, available }: { categories: ExpenseCategory[]; expenses: Expense[]; available: string }) {
  return (
    <>
      <Card title="Registar despesa">
        {categories.length === 0 ? (
          <EmptyState>Sem categorias variáveis. Crie-as em Cadastros › Categorias de despesa.</EmptyState>
        ) : (
          <ActionForm action={createExpense} className="grid gap-3 sm:grid-cols-2">
            <Field label="Categoria">
              <select name="categoryId" required className={inputClass} defaultValue="">
                <option value="" disabled>
                  Escolha…
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({ENVELOPE_LABELS[c.defaultEnvelope]})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Valor (Kz)" hint={`Disponível: ${available}`}>
              <input name="amount" required inputMode="decimal" placeholder="0,00" className={inputClass} />
            </Field>
            <Field label="Descrição">
              <input name="description" required maxLength={200} className={inputClass} />
            </Field>
            <Field label="Data">
              <input name="expenseDate" type="date" required defaultValue={today()} className={inputClass} />
            </Field>
            <Field label="Recibo (foto ou PDF)">
              <input name="receipt" type="file" accept="image/*,application/pdf" capture="environment" required className={fileInputClass} />
            </Field>
            <InCashField label="Paga em numerário" hint="Sai da gaveta do caixa do dia." defaultChecked />
            <div className="sm:col-span-2">
              <SubmitButton className="w-full sm:w-auto">Registar despesa</SubmitButton>
            </div>
          </ActionForm>
        )}
      </Card>

      <Card title="Despesas do mês">
        <ExpenseList expenses={expenses} empty="Sem despesas neste mês." />
      </Card>
    </>
  );
}

function Bills({ period, categories, expenses, available }: { period: string; categories: ExpenseCategory[]; expenses: Expense[]; available: string }) {
  if (categories.length === 0) {
    return (
      <Card>
        <EmptyState>Sem categorias fixas (renda, água e luz). Crie-as em Cadastros › Categorias de despesa.</EmptyState>
      </Card>
    );
  }
  const paidOf = (categoryId: string) => expenses.filter((e) => e.categoryId === categoryId);
  const firstUnpaid = categories.find((c) => paidOf(c.id).length === 0) ?? categories[0];

  return (
    <>
      <Card title={`Contas de ${periodLabel(period).toLowerCase()}`}>
        <ul className="divide-y divide-line">
          {categories.map((c) => {
            const paid = paidOf(c.id);
            return (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <div>
                  <div className="font-semibold">{c.name}</div>
                  <div className="text-sm text-muted">
                    {paid.length === 0 ? `Envelope: ${ENVELOPE_LABELS[c.defaultEnvelope]}` : `Paga em ${paid.map((e) => formatDate(e.expenseDate)).join(", ")}`}
                  </div>
                </div>
                {paid.length === 0 ? (
                  <Badge tone="warning">Por pagar</Badge>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="font-bold tabular-nums">{formatKz(paid.reduce((total, e) => total + Number(e.amount), 0))}</span>
                    <Badge tone="success">Paga</Badge>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Pagar renda ou luz">
        <ActionForm action={payBill} className="grid gap-3 sm:grid-cols-2">
          <fieldset className="flex flex-col gap-1.5 text-sm sm:col-span-2">
            <legend className="mb-1.5 font-semibold">Conta</legend>
            <div className="grid grid-cols-2 gap-2">
              {categories.map((c) => (
                <label
                  key={c.id}
                  className="cursor-pointer rounded-2xl bg-field px-4 py-3 transition has-checked:bg-brand has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
                >
                  <input type="radio" name="categoryId" value={c.id} required defaultChecked={c.id === firstUnpaid.id} className="sr-only" />
                  <span className="block font-semibold">{c.name}</span>
                  <span className="block text-xs opacity-75">{paidOf(c.id).length === 0 ? "Por pagar" : "Já paga este mês"}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="Valor (Kz)" hint={`Disponível: ${available}`}>
            <input name="amount" required inputMode="decimal" placeholder="0,00" className={inputClass} />
          </Field>
          <Field label="Data do pagamento">
            <input name="expenseDate" type="date" required defaultValue={today()} className={inputClass} />
          </Field>
          <Field label="Descrição (opcional)" hint={`Se ficar vazia: «${firstUnpaid.name} de ${periodLabel(today().slice(0, 7)).toLowerCase()}»`}>
            <input name="description" maxLength={200} className={inputClass} />
          </Field>
          <Field label="Recibo (foto ou PDF)">
            <input name="receipt" type="file" accept="image/*,application/pdf" capture="environment" required className={fileInputClass} />
          </Field>
          <InCashField label="Paga em numerário" hint="Deixe por marcar se foi por transferência." />
          <div className="sm:col-span-2">
            <SubmitButton className="w-full sm:w-auto">Registar pagamento</SubmitButton>
          </div>
        </ActionForm>
      </Card>

      <Card title="Pagamentos do mês">
        <ExpenseList expenses={expenses} empty="Sem pagamentos de renda ou luz neste mês." />
      </Card>
    </>
  );
}

function ExpenseList({ expenses, empty }: { expenses: Expense[]; empty: string }) {
  if (expenses.length === 0) return <EmptyState>{empty}</EmptyState>;
  return (
    <ul className="divide-y divide-line">
      {expenses.map((e) => (
        <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
          <div>
            <div className="font-semibold">{e.description}</div>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
              <span>{formatDate(e.expenseDate)}</span>
              <span>· {e.categoryName}</span>
              <Badge tone={e.envelope === "RENT" ? "info" : "neutral"}>{ENVELOPE_LABELS[e.envelope]}</Badge>
              {e.recurringExpenseId && <Badge>Recorrente</Badge>}
              {e.inCash && <Badge>Numerário</Badge>}
              {e.hasReceipt && (
                <a href={`/expenses/${e.id}/receipt`} target="_blank" rel="noopener" className="font-semibold text-brand underline-offset-2 hover:underline">
                  Ver recibo
                </a>
              )}
            </div>
            {(e.createdByName || e.recurringExpenseId) && (
              <div className="text-xs text-muted">{e.createdByName ? `Registado por ${e.createdByName}` : "Gerada automaticamente"}</div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold tabular-nums">{formatKz(e.amount)}</span>
            {!e.hasReceipt && <AttachReceipt id={e.id} action={attachExpenseReceipt} />}
            <ActionForm action={deleteExpense}>
              <input type="hidden" name="id" value={e.id} />
              <SubmitButton variant="ghost" size="sm" pendingText="…">
                Apagar
              </SubmitButton>
            </ActionForm>
          </div>
        </li>
      ))}
    </ul>
  );
}
