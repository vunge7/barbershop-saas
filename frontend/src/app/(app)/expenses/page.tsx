import { ActionForm } from "@/components/action-form";
import { PeriodNav } from "@/components/period-nav";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Card, EmptyState, Field, PageHeader, Stat, inputClass } from "@/components/ui";
import { api } from "@/lib/api";
import { currentPeriod, ENVELOPE_LABELS, formatDate, formatKz, isPeriod, today } from "@/lib/format";
import { requireSession } from "@/lib/session";
import type { EnvelopeBalance, Expense, ExpenseCategory } from "@/lib/types";
import { createExpense, deleteExpense } from "./actions";

export default async function ExpensesPage({ searchParams }: PageProps<"/expenses">) {
  await requireSession(["PARTNER", "MANAGER"]);
  const { period: raw } = await searchParams;
  const period = isPeriod(raw) ? raw : currentPeriod();
  const [year, month] = period.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const [expenses, categories, envelopes] = await Promise.all([
    api<Expense[]>(`/expenses?from=${period}-01&to=${period}-${lastDay}`),
    api<ExpenseCategory[]>("/expense-categories"),
    api<EnvelopeBalance[]>(`/envelopes?period=${period}`),
  ]);
  const total = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Despesas" actions={<PeriodNav period={period} basePath="/expenses" />} />

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Despesas do mês" value={formatKz(total)} />
        {envelopes.map((e) => (
          <Stat
            key={e.envelope}
            label={`Envelope ${ENVELOPE_LABELS[e.envelope]} (saldo)`}
            value={formatKz(e.balance)}
            tone={e.negative ? "danger" : undefined}
          />
        ))}
      </div>

      <Card title="Registar despesa">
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
          <Field label="Valor (Kz)">
            <input name="amount" required inputMode="decimal" placeholder="0,00" className={inputClass} />
          </Field>
          <Field label="Descrição">
            <input name="description" required maxLength={200} className={inputClass} />
          </Field>
          <Field label="Data">
            <input name="expenseDate" type="date" required defaultValue={today()} className={inputClass} />
          </Field>
          <Field label="Envelope" hint="Por omissão, o da categoria">
            <select name="envelope" className={inputClass} defaultValue="">
              <option value="">Da categoria</option>
              <option value="EXPENSES">Despesas</option>
              <option value="RENT">Renda</option>
            </select>
          </Field>
          <Field label="Recibo (foto ou PDF)">
            <input name="receipt" type="file" accept="image/*,application/pdf" capture="environment" className="text-sm" />
          </Field>
          <div className="sm:col-span-2">
            <SubmitButton>Registar despesa</SubmitButton>
          </div>
        </ActionForm>
      </Card>

      <Card title="Despesas do mês">
        {expenses.length === 0 ? (
          <EmptyState>Sem despesas neste mês.</EmptyState>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {expenses.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <div className="font-medium">{e.description}</div>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-500">
                    <span>{formatDate(e.expenseDate)}</span>
                    <span>· {e.categoryName}</span>
                    <Badge tone={e.envelope === "RENT" ? "info" : "neutral"}>{ENVELOPE_LABELS[e.envelope]}</Badge>
                    {e.recurringExpenseId && <Badge>Recorrente</Badge>}
                    {e.hasReceipt && (
                      <a href={`/expenses/${e.id}/receipt`} target="_blank" rel="noopener" className="underline">
                        Ver recibo
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold tabular-nums">{formatKz(e.amount)}</span>
                  <ActionForm action={deleteExpense}>
                    <input type="hidden" name="id" value={e.id} />
                    <SubmitButton variant="ghost" pendingText="…">
                      Apagar
                    </SubmitButton>
                  </ActionForm>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
