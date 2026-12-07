"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError, runAction, type ActionState } from "@/lib/api";
import type { Expense } from "@/lib/types";

export async function createExpense(_: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    const envelope = String(formData.get("envelope") ?? "");
    const expense = await api<Expense>("/expenses", {
      method: "POST",
      json: {
        categoryId: String(formData.get("categoryId") ?? ""),
        description: String(formData.get("description") ?? ""),
        amount: String(formData.get("amount") ?? "").replace(",", "."),
        expenseDate: String(formData.get("expenseDate") ?? ""),
        envelope: envelope || null,
      },
    });
    const receipt = formData.get("receipt");
    if (receipt instanceof File && receipt.size > 0) {
      const upload = new FormData();
      upload.append("file", receipt, receipt.name);
      try {
        await api(`/expenses/${expense.id}/receipt`, { method: "POST", body: upload });
      } catch (error) {
        // A despesa já ficou registada; só o recibo falhou
        if (!(error instanceof ApiError)) throw error;
        revalidatePath("/expenses");
        return `Despesa registada, mas o recibo não foi aceite: ${error.message}`;
      }
    }
    revalidatePath("/expenses");
    return "Despesa registada.";
  });
}

export async function deleteExpense(_: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api(`/expenses/${String(formData.get("id"))}`, { method: "DELETE" });
    revalidatePath("/expenses");
    return "Despesa apagada.";
  });
}
