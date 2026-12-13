"use server";

import { api, invalidate, runAction, type ActionState } from "@/lib/api";

const text = (data: FormData, name: string) => String(data.get(name) ?? "").trim();
// "1 500,50" -> "1500.50": a API recebe valores decimais em string
const amount = (data: FormData) => text(data, "amount").replace(/\s/g, "").replace(",", ".");

/** Credor ou beneficiário escolhido numa lista com valores "partner:<id>" ou "professional:<id>". */
function person(data: FormData, name: string): { kind: string; id: string } {
  const [kind, id] = text(data, name).split(":");
  return { kind: kind ?? "", id: id ?? "" };
}

export async function createAdvance(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    const who = person(data, "person");
    await api("/advances", {
      method: "POST",
      json: {
        partnerId: who.kind === "partner" ? who.id : null,
        professionalId: who.kind === "professional" ? who.id : null,
        amount: amount(data),
        advanceDate: text(data, "advanceDate"),
        description: text(data, "description") || null,
      },
    });
    invalidate("advances", "closings", "reports");
    return "Adiantamento registado.";
  });
}

export async function deleteAdvance(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api(`/advances/${text(data, "id")}`, { method: "DELETE" });
    invalidate("advances", "closings", "reports");
    return "Adiantamento apagado.";
  });
}

export async function createLoan(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    const lender = person(data, "lender");
    await api("/loans", {
      method: "POST",
      json: {
        partnerId: lender.kind === "partner" ? lender.id : null,
        lenderName: lender.kind === "partner" ? null : text(data, "lenderName"),
        amount: amount(data),
        loanDate: text(data, "loanDate"),
        envelope: text(data, "envelope") || "EXPENSES",
        description: text(data, "description") || null,
      },
    });
    invalidate("loans", "envelopes", "reports", "closings");
    return "Empréstimo registado.";
  });
}

export async function deleteLoan(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api(`/loans/${text(data, "id")}`, { method: "DELETE" });
    invalidate("loans", "envelopes", "reports", "closings");
    return "Empréstimo apagado.";
  });
}

export async function repayLoan(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api(`/loans/${text(data, "loanId")}/repayments`, {
      method: "POST",
      json: {
        amount: amount(data),
        repaymentDate: text(data, "repaymentDate"),
        description: text(data, "description") || null,
      },
    });
    invalidate("loans", "envelopes", "reports", "closings");
    return "Reembolso registado.";
  });
}

export async function deleteRepayment(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api(`/loans/${text(data, "loanId")}/repayments/${text(data, "id")}`, { method: "DELETE" });
    invalidate("loans", "envelopes", "reports", "closings");
    return "Reembolso apagado.";
  });
}
