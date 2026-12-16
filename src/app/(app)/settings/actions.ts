"use server";

import { api, invalidate, runAction, type ActionState, type Tag } from "@/lib/api";

const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
const money = (data: FormData, key: string) => text(data, key).replace(/\s/g, "").replace(",", ".");
const optional = (value: string) => (value === "" ? null : value);

function done(message: string, ...tags: Tag[]) {
  invalidate(...tags);
  return message;
}

export async function saveCompany(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api("/company", { method: "PUT", json: { businessType: text(data, "businessType") } });
    // A aparência está no layout da app, que lê /me
    invalidate("me");
    return "Aparência guardada.";
  });
}

export async function createPartner(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api("/partners", { method: "POST", json: { userId: text(data, "userId") } });
    return done("Sócio adicionado.", "partners", "closings");
  });
}

export async function setPartnerActive(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api(`/partners/${text(data, "id")}`, { method: "PUT", json: { active: text(data, "active") === "true" } });
    return done("Sócio actualizado.", "partners", "closings");
  });
}

export async function createUser(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api("/users", {
      method: "POST",
      json: {
        username: text(data, "username"),
        name: text(data, "name"),
        email: optional(text(data, "email")),
        phone: optional(text(data, "phone")),
        // A palavra-passe vai tal como foi escrita (espaços incluídos)
        password: String(data.get("password") ?? ""),
        roles: data.getAll("roles").map(String),
      },
    });
    return done("Utilizador criado. No primeiro login terá de definir uma nova palavra-passe.", "users", "professionals");
  });
}

export async function deleteUser(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api(`/users/${text(data, "id")}`, { method: "DELETE" });
    return done("Utilizador removido.", "users", "professionals");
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
    return done("Utilizador actualizado. Os papéis novos valem a partir da próxima entrada (ou em até 15 minutos).", "users", "professionals", "me");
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
    return done(id ? "Profissional actualizado." : "Profissional adicionado.", "professionals");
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
    return done(id ? "Serviço actualizado." : "Serviço adicionado.", "services");
  });
}

export async function createCategory(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    await api("/expense-categories", {
      method: "POST",
      json: { name: text(data, "name"), type: text(data, "type"), defaultEnvelope: text(data, "defaultEnvelope") },
    });
    return done("Categoria adicionada.", "expense-categories");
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
    return done(id ? "Despesa recorrente actualizada." : "Despesa recorrente adicionada.", "recurring-expenses");
  });
}

export async function saveSplitRules(_: ActionState, data: FormData): Promise<ActionState> {
  return runAction(async () => {
    // Campos vazios ou a zero ficam de fora: a API só aceita percentagens e salários maiores que zero
    const percent = (key: string) => text(data, key).replace(",", ".");
    const filled = (value: string | undefined) => !!value && Number(value) !== 0;
    const all: { destination: string; partnerId?: string; professionalId?: string; percentage?: string; amount?: string }[] = [
      { destination: "PROFESSIONALS", percentage: percent("PROFESSIONALS") },
      ...data.getAll("partnerId").map(String).map((partnerId) => ({ destination: "PARTNER", partnerId, percentage: percent(`partner-${partnerId}`) })),
      { destination: "EXPENSES", percentage: percent("EXPENSES") },
      { destination: "RENT", percentage: percent("RENT") },
      // Percentagens próprias (contrato) de alguns profissionais: ficam fora dos 100%
      ...data
        .getAll("ownProfessionalId")
        .map(String)
        .map((professionalId) => ({ destination: "PROFESSIONALS", professionalId, percentage: percent(`own-${professionalId}`) })),
      // Salários mensais: pagos pelo envelope dos salários, também fora dos 100%
      ...data
        .getAll("salaryProfessionalId")
        .map(String)
        .map((professionalId) => ({ destination: "SALARIES", professionalId, amount: money(data, `salary-${professionalId}`) })),
    ];
    const rules = all.filter((rule) => filled(rule.destination === "SALARIES" ? rule.amount : rule.percentage));
    await api("/split-rules", { method: "POST", json: { validFrom: text(data, "validFrom"), rules } });
    // A divisão entra no fecho do mês, nos envelopes, nos relatórios e na parte estimada de cada profissional
    return done("Divisão guardada.", "split-rules", "closings", "envelopes", "reports", "visits");
  });
}

export async function generateRecurring(): Promise<ActionState> {
  return runAction(async () => {
    const result = await api<{ created: number; skipped: number }>("/recurring-expenses/generate", { method: "POST" });
    invalidate("expenses", "envelopes", "reports", "closings");
    // As que não têm saldo no envelope ficam por gerar e são tentadas de novo todos os dias
    const skipped = result.skipped > 0 ? ` ${result.skipped} por gerar por falta de saldo no envelope.` : "";
    if (result.created === 0 && result.skipped === 0) return done("Nada a gerar: as despesas deste mês já existem.", "recurring-expenses");
    return done(`${result.created} despesa(s) criada(s).${skipped}`, "recurring-expenses");
  });
}
