"use client";

import { useActionState, useState } from "react";
import { Alert, Field, chipClass as chip, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { formatKz, PAYMENT_LABELS } from "@/lib/format";
import type { Professional, Service } from "@/lib/types";
import { createVisit } from "../actions";

const legend = "mb-2 text-[17px] font-bold tracking-tight";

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
        <legend className={legend}>Profissional</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {professionals.map((p) => (
            <button type="button" key={p.id} className={chip(professionalId === p.id)} onClick={() => setProfessionalId(p.id)} aria-pressed={professionalId === p.id}>
              <span className="block font-semibold">{p.name}</span>
              {p.specialty && <span className="block text-xs opacity-70">{p.specialty}</span>}
            </button>
          ))}
        </div>
        <input type="hidden" name="professionalId" value={professionalId} />
      </fieldset>

      <fieldset>
        <legend className={legend}>Serviços</legend>
        <div className="grid grid-cols-2 gap-2">
          {services.map((s) => (
            <button type="button" key={s.id} className={chip(selected.includes(s.id))} onClick={() => toggle(s.id)} aria-pressed={selected.includes(s.id)}>
              <span className="block font-semibold">{s.name}</span>
              <span className="block text-xs tabular-nums opacity-70">{formatKz(s.price)}</span>
            </button>
          ))}
        </div>
        {selected.map((id) => (
          <input key={id} type="hidden" name="serviceId" value={id} />
        ))}
      </fieldset>

      <fieldset>
        <legend className={legend}>Pagamento</legend>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(PAYMENT_LABELS).map(([value, label]) => (
            <button type="button" key={value} className={chip(payment === value)} onClick={() => setPayment(value)} aria-pressed={payment === value}>
              {label}
            </button>
          ))}
        </div>
        <input type="hidden" name="paymentMethod" value={payment} />
      </fieldset>

      <details className="rounded-3xl bg-surface p-4">
        <summary className="cursor-pointer text-sm font-semibold">Cliente (opcional)</summary>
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

      {/* Fica colado por cima do menu inferior */}
      <div className="sticky bottom-[calc(5.25rem+env(safe-area-inset-bottom))] rounded-3xl bg-surface p-4 shadow-xl ring-1 shadow-black/10 ring-line">
        <div className="mb-3 flex items-baseline justify-between">
          <span className="text-sm text-muted">Total</span>
          <span className="text-2xl font-extrabold tracking-tight tabular-nums">{formatKz(total)}</span>
        </div>
        <SubmitButton size="lg" className="w-full" pendingText="A registar…">
          Registar atendimento
        </SubmitButton>
      </div>
    </>
  );
}
