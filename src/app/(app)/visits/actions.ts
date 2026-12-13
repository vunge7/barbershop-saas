"use server";

import { api, invalidate, runAction, type ActionState } from "@/lib/api";
import { formatKz } from "@/lib/format";
import { receiptOf, sendReceipt, uploadReceipt } from "@/lib/receipts";
import type { Visit } from "@/lib/types";

const NO_RECEIPT = "Tire a foto do comprovativo do pagamento.";

export async function createVisit(_: ActionState, formData: FormData): Promise<ActionState> {
  const serviceIds = formData.getAll("serviceId").map(String).filter(Boolean);
  const professionalId = String(formData.get("professionalId") ?? "");
  const paymentMethod = String(formData.get("paymentMethod") ?? "CASH");
  const receipt = receiptOf(formData);
  if (!professionalId) return { error: "Escolha o profissional." };
  if (serviceIds.length === 0) return { error: "Escolha pelo menos um serviço." };
  // Só o numerário dispensa a foto do comprovativo
  if (paymentMethod !== "CASH" && !receipt) return { error: NO_RECEIPT };

  return runAction(async () => {
    const visit = await api<Visit>("/visits", {
      method: "POST",
      json: {
        professionalId,
        serviceIds,
        paymentMethod,
        customerName: String(formData.get("customerName") ?? "").trim() || null,
        customerPhone: String(formData.get("customerPhone") ?? "").trim() || null,
      },
    });
    // O atendimento já ficou registado mesmo que a foto falhe; pode ser anexada depois na lista
    const error = receipt && (await uploadReceipt(`/visits/${visit.id}/receipt`, receipt));
    invalidate("visits", "closings", "reports", "cash-sessions");
    const done = `Atendimento registado: ${visit.professionalName}, ${formatKz(visit.total)}`;
    return error ? `${done}, mas a foto não foi aceite: ${error}` : `${done}.`;
  });
}

/** Junta (ou substitui) a foto do comprovativo de um atendimento já registado. */
export async function attachVisitReceipt(_: ActionState, formData: FormData): Promise<ActionState> {
  const receipt = receiptOf(formData);
  if (!receipt) return { error: NO_RECEIPT };
  return runAction(async () => {
    await sendReceipt(`/visits/${String(formData.get("id"))}/receipt`, receipt);
    invalidate("visits", "cash-sessions");
    return "Comprovativo anexado.";
  });
}

export async function voidVisit(_: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(formData.get("id"));
  const reason = String(formData.get("reason") ?? "").trim();
  if (!reason) return { error: "Indique o motivo da anulação." };
  return runAction(async () => {
    await api(`/visits/${id}/void`, { method: "POST", json: { reason } });
    invalidate("visits", "closings", "reports", "cash-sessions");
    return "Atendimento anulado.";
  });
}
