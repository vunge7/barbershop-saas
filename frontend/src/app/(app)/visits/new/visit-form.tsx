"use client";

import clsx from "clsx";
import { useActionState, useState } from "react";
import { Alert, Field, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { formatKz, PAYMENT_LABELS } from "@/lib/format";
import type { Professional, Service } from "@/lib/types";
import { createVisit } from "../actions";

const chip = (selected: boolean) =>
  clsx(
    "rounded-xl border px-3 py-3 text-left text-sm transition active:scale-[0.98]",
    selected
      ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
      : "border-zinc-300 bg-white hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900",
  );

export function VisitForm({ professionals, services }: { professionals: Professional[]; services: Service[] }) {
  const [state, formAction] = useActionState(createVisit, {});
  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state.ok && state.message && <Alert tone="success">{state.message}</Alert>}
      {/* A key muda a cada registo com sucesso e limpa as escolhas */}
      <VisitFields key={state.key ?? "new"} professionals={professionals} services={services} error={state.error} />
    </form>
  );
}

function VisitFields({ professionals, services, error }: { professionals: Professional[]; services: Service[]; error?: string }) {
  const [professionalId, setProfessionalId] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [payment, setPayment] = useState("CASH");

  const total = selected.reduce((sum, id) => sum + Number(services.find((s) => s.id === id)?.price ?? 0), 0);
  const toggle = (id: string) => setSelected((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  return (
    <>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Profissional</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {professionals.map((p) => (
            <button type="button" key={p.id} className={chip(professionalId === p.id)} onClick={() => setProfessionalId(p.id)} aria-pressed={professionalId === p.id}>
              <span className="block font-medium">{p.name}</span>
              {p.specialty && <span className="block text-xs opacity-70">{p.specialty}</span>}
            </button>
          ))}
        </div>
        <input type="hidden" name="professionalId" value={professionalId} />
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Serviços</legend>
        <div className="grid grid-cols-2 gap-2">
          {services.map((s) => (
            <button type="button" key={s.id} className={chip(selected.includes(s.id))} onClick={() => toggle(s.id)} aria-pressed={selected.includes(s.id)}>
              <span className="block font-medium">{s.name}</span>
              <span className="block text-xs tabular-nums opacity-70">{formatKz(s.price)}</span>
            </button>
          ))}
        </div>
        {selected.map((id) => (
          <input key={id} type="hidden" name="serviceId" value={id} />
        ))}
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Pagamento</legend>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(PAYMENT_LABELS).map(([value, label]) => (
            <button type="button" key={value} className={chip(payment === value)} onClick={() => setPayment(value)} aria-pressed={payment === value}>
              {label}
            </button>
          ))}
        </div>
        <input type="hidden" name="paymentMethod" value={payment} />
      </fieldset>

      <details className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
        <summary className="cursor-pointer text-sm font-medium">Cliente (opcional)</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Nome">
            <input name="customerName" className={inputClass} autoComplete="off" />
          </Field>
          <Field label="Telefone">
            <input name="customerPhone" className={inputClass} inputMode="tel" autoComplete="off" />
          </Field>
        </div>
      </details>

      {error && <Alert>{error}</Alert>}

      <div className="sticky bottom-0 -mx-4 border-t border-zinc-200 bg-zinc-50/95 px-4 py-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
        <div className="mb-2 flex items-baseline justify-between">
          <span className="text-sm text-zinc-500">Total</span>
          <span className="text-2xl font-semibold tabular-nums">{formatKz(total)}</span>
        </div>
        <SubmitButton size="lg" className="w-full" pendingText="A registar…">
          Registar atendimento
        </SubmitButton>
      </div>
    </>
  );
}
