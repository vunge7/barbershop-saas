"use server";

import { api, invalidate, runAction, type ActionState } from "@/lib/api";
import { periodLabel } from "@/lib/format";
import { receiptOf, sendReceipt, uploadReceipt } from "@/lib/receipts";
import type { Expense, ExpenseCategory } from "@/lib/types";

const NO_RECEIPT = "Tire a foto do recibo (ou escolha o PDF).";

export async function createExpense(_: ActionState, formData: FormData): Promise<ActionState> {
  const receipt = receiptOf(formData);
  if (!receipt) return { error: NO_RECEIPT };
  return runAction(() => saveExpense(formData, receipt, String(formData.get("description") ?? ""), "Despesa registada."));
}

/** Pagamento de uma conta fixa (renda, água e luz); a descrição é opcional. */
export async function payBill(_: ActionState, formData: FormData): Promise<ActionState> {
  const receipt = receiptOf(formData);
  if (!receipt) return { error: NO_RECEIPT };
  return runAction(async () => {
    let description = String(formData.get("description") ?? "").trim();
    const expenseDate = String(formData.get("expenseDate") ?? "");
    if (!description && /^\d{4}-\d{2}/.test(expenseDate)) {
      // Sem descrição: "Renda de dezembro de 2026"
      const categories = await api<ExpenseCategory[]>("/expense-categories");
      const category = categories.find((c) => c.id === formData.get("categoryId"));
      if (category) description = `${category.name} de ${periodLabel(expenseDate.slice(0, 7)).toLowerCase()}`;
    }
    return saveExpense(formData, receipt, description, "Pagamento registado.");
  });
}

async function saveExpense(formData: FormData, receipt: File, description: string, success: string): Promise<string> {
  // O envelope não é enviado: a API usa o envelope por omissão da categoria
  const expense = await api<Expense>("/expenses", {
    method: "POST",
    json: {
      categoryId: String(formData.get("categoryId") ?? ""),
      description,
      amount: String(formData.get("amount") ?? "").replace(/\s/g, "").replace(",", "."),
      expenseDate: String(formData.get("expenseDate") ?? ""),
      inCash: formData.get("inCash") === "true",
    },
  });
  // A despesa já ficou registada mesmo que o recibo falhe; pode ser anexado depois na lista
  const error = await uploadReceipt(`/expenses/${expense.id}/receipt`, receipt);
  invalidate("expenses", "envelopes", "reports", "closings", "cash-sessions");
  return error ? `${success.slice(0, -1)}, mas o recibo não foi aceite: ${error}` : success;
}

/** Junta (ou substitui) o recibo de uma despesa já registada, ex. as geradas pelas recorrentes. */
export async function attachExpenseReceipt(_: ActionState, formData: FormData): Promise<ActionState> {
  const receipt = receiptOf(formData);
  if (!receipt) return { error: NO_RECEIPT };
  return runAction(async () => {
    await sendReceipt(`/expenses/${String(formData.get("id"))}/receipt`, receipt);
    invalidate("expenses", "cash-sessions");
    return "Recibo anexado.";
  });
}

export async function deleteExpense(_: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api(`/expenses/${String(formData.get("id"))}`, { method: "DELETE" });
    invalidate("expenses", "envelopes", "reports", "closings", "cash-sessions");
    return "Despesa apagada.";
  });
}
