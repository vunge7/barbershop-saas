"use server";

import { revalidatePath } from "next/cache";
import { api, runAction, type ActionState } from "@/lib/api";
import { isPeriod } from "@/lib/format";

function period(data: FormData): string {
  const value = String(data.get("period"));
  if (!isPeriod(value)) throw new Error("Período inválido");
  return value;
}

export async function calculateClosing(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api(`/closings/${period(data)}/calculate`, { method: "POST" });
    revalidatePath("/dashboard");
    return "Fecho calculado.";
  });
}

export async function submitClosing(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api(`/closings/${period(data)}/submit`, { method: "POST" });
    revalidatePath("/dashboard");
    return "Fecho submetido para aprovação dos sócios.";
  });
}

export async function approveClosing(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    const closing = await api<{ status: string }>(`/closings/${period(data)}/approve`, { method: "POST" });
    revalidatePath("/dashboard");
    return closing.status === "CLOSED" ? "Aprovado. Todos os sócios aprovaram: o mês está fechado." : "Aprovação registada.";
  });
}

export async function payLine(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api(`/closings/${period(data)}/lines/${String(data.get("lineId"))}/pay`, { method: "POST" });
    revalidatePath("/dashboard");
    return "Pagamento registado.";
  });
}
