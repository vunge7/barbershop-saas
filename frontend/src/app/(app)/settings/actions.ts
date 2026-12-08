"use server";

import { revalidatePath } from "next/cache";
import { api, runAction, type ActionState } from "@/lib/api";

const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
const money = (data: FormData, key: string) => text(data, key).replace(/\s/g, "").replace(",", ".");
const optional = (value: string) => (value === "" ? null : value);

function done(message: string) {
  revalidatePath("/settings");
  return message;
}

export async function createPartner(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api("/partners", { method: "POST", json: { userId: text(data, "userId") } });
    return done("Sócio adicionado.");
  });
}

export async function setPartnerActive(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api(`/partners/${text(data, "id")}`, { method: "PUT", json: { active: text(data, "active") === "true" } });
    return done("Sócio actualizado.");
  });
}

export async function saveUser(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api(`/users/${text(data, "id")}`, {
      method: "PUT",
      json: {
        name: text(data, "name"),
        email: optional(text(data, "email")),
        phone: optional(text(data, "phone")),
        active: text(data, "active") === "true",
        roles: data.getAll("roles").map(String),
      },
    });
    return done("Utilizador actualizado. Os papéis novos valem a partir da próxima entrada (ou em até 15 minutos).");
  });
}

export async function saveProfessional(_: ActionState, data: FormData): Promise<ActionState> {
  const id = text(data, "id");
  return runAction(async () => {
    await api(id ? `/professionals/${id}` : "/professionals", {
      method: id ? "PUT" : "POST",
      json: {
        name: text(data, "name"),
        specialty: optional(text(data, "specialty")),
        userId: optional(text(data, "userId")),
        active: data.has("active") ? text(data, "active") === "true" : true,
      },
    });
    return done(id ? "Profissional actualizado." : "Profissional adicionado.");
  });
}

export async function saveService(_: ActionState, data: FormData): Promise<ActionState> {
  const id = text(data, "id");
  return runAction(async () => {
    const duration = text(data, "durationMin");
    await api(id ? `/services/${id}` : "/services", {
      method: id ? "PUT" : "POST",
      json: {
        name: text(data, "name"),
        category: optional(text(data, "category")),
        price: money(data, "price"),
        durationMin: duration ? Number(duration) : null,
        active: data.has("active") ? text(data, "active") === "true" : true,
      },
    });
    return done(id ? "Serviço actualizado." : "Serviço adicionado.");
  });
}

export async function createCategory(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api("/expense-categories", {
      method: "POST",
      json: { name: text(data, "name"), type: text(data, "type"), defaultEnvelope: text(data, "defaultEnvelope") },
    });
    return done("Categoria adicionada.");
  });
}

export async function saveRecurring(_: ActionState, data: FormData): Promise<ActionState> {
  const id = text(data, "id");
  return runAction(async () => {
    await api(id ? `/recurring-expenses/${id}` : "/recurring-expenses", {
      method: id ? "PUT" : "POST",
      json: {
        categoryId: text(data, "categoryId"),
        description: text(data, "description"),
        amount: money(data, "amount"),
        dayOfMonth: Number(text(data, "dayOfMonth")),
        envelope: optional(text(data, "envelope")),
        active: data.has("active") ? text(data, "active") === "true" : true,
      },
    });
    return done(id ? "Despesa recorrente actualizada." : "Despesa recorrente adicionada.");
  });
}

export async function generateRecurring(): Promise<ActionState> {
  return runAction(async () => {
    const result = await api<{ created: number }>("/recurring-expenses/generate", { method: "POST" });
    revalidatePath("/expenses");
    return done(result.created === 0 ? "Nada a gerar: as despesas deste mês já existem." : `${result.created} despesa(s) criada(s).`);
  });
}
