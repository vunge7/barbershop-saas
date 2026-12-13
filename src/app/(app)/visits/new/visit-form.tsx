"use client";

import { useActionState, useState, type KeyboardEvent } from "react";
import clsx from "clsx";
import { Icon } from "@/components/icons";
import { Field, chipClass as chip, fileInputClass, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { notify } from "@/components/toaster";
import type { ActionState } from "@/lib/api";
import { prepareUploads } from "@/lib/compress-image";
import { formatKz, PAYMENT_LABELS } from "@/lib/format";
import type { Professional, Service } from "@/lib/types";
import { createVisit } from "../actions";

const legend = "mb-2 text-[17px] font-bold tracking-tight";

// Pesquisa sem distinguir maiúsculas nem acentos ("coloracao" encontra "Coloração")
const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function VisitForm({ professionals, services }: { professionals: Professional[]; services: Service[] }) {
  const [state, formAction] = useActionState(async (previous: ActionState, formData: FormData): Promise<ActionState> => {
    // Foto reduzida antes de sair do browser (limite de tamanho do pedido na Vercel), como no ActionForm
    const error = await prepareUploads(formData);
    const result = error ? { error } : await createVisit(previous, formData);
    notify(result);
    return result;
  }, {});
  return (
    <form action={formAction} className="flex flex-col gap-5">
      {/* A key muda a cada registo com sucesso e limpa as escolhas */}
      <VisitFields key={state.key ?? "new"} professionals={professionals} services={services} />
    </form>
  );
}

function VisitFields({ professionals, services }: { professionals: Professional[]; services: Service[] }) {
  const [professionalId, setProfessionalId] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [payment, setPayment] = useState("CASH");
  const [query, setQuery] = useState("");

  const selectedServices = selected.map((id) => services.find((s) => s.id === id)).filter((s): s is Service => !!s);
  const total = selectedServices.reduce((sum, s) => sum + Number(s.price), 0);
  const toggle = (id: string) => setSelected((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  const term = normalize(query.trim());
  const visible = term ? services.filter((s) => normalize(`${s.name} ${s.category ?? ""}`).includes(term)) : services;

  // Enter não submete o formulário; se só houver um resultado, escolhe-o e limpa a pesquisa
  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (term && visible.length === 1) {
      toggle(visible[0].id);
      setQuery("");
    }
  };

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
        {/* Os escolhidos ficam sempre à vista, mesmo quando a pesquisa os esconde da grelha */}
        {selected.length > 0 && (
          <ul className="mb-3 flex flex-wrap gap-2" aria-label="Serviços escolhidos">
            {selectedServices.map((s) => (
              <li key={s.id} className="inline-flex items-center gap-1 rounded-full bg-brand/10 py-1 pr-1 pl-3 text-sm">
                <span className="font-semibold">{s.name}</span>
                <span className="text-xs tabular-nums opacity-70">{formatKz(s.price)}</span>
                <button type="button" onClick={() => toggle(s.id)} aria-label={`Remover ${s.name}`} className="grid size-7 place-items-center rounded-full hover:bg-brand/15">
                  <Icon name="close" className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="relative mb-3">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
          {/* Sem name: a pesquisa não é enviada com o formulário */}
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onSearchKey}
            placeholder="Pesquisar serviço…"
            aria-label="Pesquisar serviço"
            autoComplete="off"
            className={clsx(inputClass, "pl-11")}
          />
        </div>
        {visible.length === 0 ? (
          <p className="rounded-2xl bg-surface px-4 py-3 text-sm text-muted">Nenhum serviço encontrado.</p>
        ) : (
          <div className="grid max-h-96 grid-cols-2 gap-2 overflow-y-auto">
            {visible.map((s) => (
              <button type="button" key={s.id} className={chip(selected.includes(s.id))} onClick={() => toggle(s.id)} aria-pressed={selected.includes(s.id)}>
                <span className="block font-semibold">{s.name}</span>
                <span className="block text-xs tabular-nums opacity-70">{formatKz(s.price)}</span>
              </button>
            ))}
          </div>
        )}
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
        <div className="mt-3">
          <Field
            label={payment === "CASH" ? "Foto do comprovativo (opcional)" : "Foto do comprovativo"}
            hint={payment === "CASH" ? undefined : "Obrigatória para cartão, transferência e Multicaixa Express."}
          >
            <input
              name="receipt"
              type="file"
              accept="image/*,application/pdf"
              capture="environment"
              required={payment !== "CASH"}
              className={fileInputClass}
            />
          </Field>
        </div>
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
