"use client";

import clsx from "clsx";
import { useState } from "react";
import { buttonClass, inputClass } from "@/components/ui";

type Option = { id: string; name: string };
type Row = { professionalId: string; amount: string };

/**
 * Salário mensal (contrato) por profissional: escolhe-se o profissional, indica-se o valor em Kz e acrescenta-se.
 * Não entra no total de 100% (os campos não têm data-percent).
 */
export function ProfessionalSalaries({ professionals, initial }: { professionals: Option[]; initial: Row[] }) {
  const [rows, setRows] = useState(initial);
  const [selected, setSelected] = useState("");
  const [amount, setAmount] = useState("");

  const available = professionals.filter((p) => !rows.some((r) => r.professionalId === p.id));
  const nameOf = (id: string) => professionals.find((p) => p.id === id)?.name ?? "—";

  function add() {
    if (!selected || amount.trim() === "") return;
    setRows([...rows, { professionalId: selected, amount: amount.trim() }]);
    setSelected("");
    setAmount("");
  }

  return (
    <div className="flex flex-col gap-2">
      {rows.length > 0 && (
        <ul className="divide-y divide-line">
          {rows.map((r) => (
            <li key={r.professionalId} className="flex items-center justify-between gap-3 py-2">
              <input type="hidden" name="salaryProfessionalId" value={r.professionalId} />
              <span>{nameOf(r.professionalId)}</span>
              <span className="flex items-center gap-1.5">
                <input
                  name={`salary-${r.professionalId}`}
                  defaultValue={r.amount}
                  inputMode="decimal"
                  required
                  className={clsx(inputClass, "w-32 text-right")}
                  aria-label={`Salário mensal: ${nameOf(r.professionalId)}`}
                />
                <span className="text-muted">Kz</span>
                <button
                  type="button"
                  onClick={() => setRows(rows.filter((x) => x.professionalId !== r.professionalId))}
                  className={buttonClass("ghost", "sm")}
                  aria-label={`Retirar ${nameOf(r.professionalId)}`}
                >
                  ×
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {available.length > 0 ? (
        // Sem name: estes campos só servem para acrescentar uma linha, não são enviados
        <div className="flex flex-wrap items-center gap-2">
          <select value={selected} onChange={(e) => setSelected(e.target.value)} className={clsx(inputClass, "min-w-40 flex-1")} aria-label="Profissional">
            <option value="">Escolha o profissional…</option>
            {available.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            inputMode="decimal"
            placeholder="Kz"
            className={clsx(inputClass, "w-32 text-right")}
            aria-label="Salário mensal"
          />
          <button
            type="button"
            onClick={add}
            disabled={!selected || amount.trim() === ""}
            className={clsx(buttonClass("secondary"), "disabled:opacity-50")}
          >
            Adicionar
          </button>
        </div>
      ) : (
        rows.length === 0 && <p className="text-sm text-muted">Ainda não há profissionais activos.</p>
      )}
    </div>
  );
}
