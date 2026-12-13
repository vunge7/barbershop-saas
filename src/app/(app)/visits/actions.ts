"use server";

import { api, invalidate, runAction, type ActionState } from "@/lib/api";
import { formatKz } from "@/lib/format";
import type { Visit } from "@/lib/types";

export async function createVisit(_: ActionState, formData: FormData): Promise<ActionState> {
  const serviceIds = formData.getAll("serviceId").map(String).filter(Boolean);
  const professionalId = String(formData.get("professionalId") ?? "");
  if (!professionalId) return { error: "Escolha o profissional." };
  if (serviceIds.length === 0) return { error: "Escolha pelo menos um serviço." };

  return runAction(async () => {
    const visit = await api<Visit>("/visits", {
      method: "POST",
      json: {
        professionalId,
        serviceIds,
        paymentMethod: String(formData.get("paymentMethod") ?? "CASH"),
        customerName: String(formData.get("customerName") ?? "").trim() || null,
        customerPhone: String(formData.get("customerPhone") ?? "").trim() || null,
      },
    });
    invalidate("visits", "closings", "reports");
    return `Atendimento registado: ${visit.professionalName}, ${formatKz(visit.total)}.`;
  });
}

export async function voidVisit(_: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(formData.get("id"));
  const reason = String(formData.get("reason") ?? "").trim();
  if (!reason) return { error: "Indique o motivo da anulação." };
  return runAction(async () => {
    await api(`/visits/${id}/void`, { method: "POST", json: { reason } });
    invalidate("visits", "closings", "reports");
    return "Atendimento anulado.";
  });
}
