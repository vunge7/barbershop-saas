"use client";

import clsx from "clsx";
import { useState } from "react";
import { buttonClass, inputClass } from "@/components/ui";

type Option = { id: string; name: string };
type Row = { professionalId: string; value: string };

/**
 * Valor por profissional, fora do total de 100% (os campos não têm data-percent): a percentagem própria (contrato)
 * ou o salário mensal. Escolhe-se o profissional, indica-se o valor e acrescenta-se. Envia `${field}ProfessionalId`
 * e `${field}-${id}` por linha.
 */
export function ProfessionalRates({
  professionals,
  initial,
  field = "own",
  unit = "%",
  valueLabel = "Percentagem própria",
}: {
  professionals: Option[];
  initial: Row[];
  field?: string;
  unit?: string;
  valueLabel?: string;
}) {
  const [rows, setRows] = useState(initial);
  const [selected, setSelected] = useState("");
  const [value, setValue] = useState("");

  const available = professionals.filter((p) => !rows.some((r) => r.professionalId === p.id));
  const nameOf = (id: string) => professionals.find((p) => p.id === id)?.name ?? "—";
  const wide = unit !== "%";

  function add() {
    if (!selected || value.trim() === "") return;
    setRows([...rows, { professionalId: selected, value: value.trim() }]);
    setSelected("");
    setValue("");
  }

  return (
    <div className="flex flex-col gap-2">
      {rows.length > 0 && (
        <ul className="divide-y divide-line">
          {rows.map((r) => (
            <li key={r.professionalId} className="flex items-center justify-between gap-3 py-2">
              <input type="hidden" name={`${field}ProfessionalId`} value={r.professionalId} />
              <span>{nameOf(r.professionalId)}</span>
              <span className="flex items-center gap-1.5">
                <input
                  name={`${field}-${r.professionalId}`}
                  defaultValue={r.value}
                  inputMode="decimal"
                  required
                  className={clsx(inputClass, "text-right", wide ? "w-32" : "w-24")}
                  aria-label={`${valueLabel}: ${nameOf(r.professionalId)}`}
                />
                <span className="text-muted">{unit}</span>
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
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            inputMode="decimal"
            placeholder={unit}
            className={clsx(inputClass, "text-right", wide ? "w-32" : "w-24")}
            aria-label={valueLabel}
          />
          <button
            type="button"
            onClick={add}
            disabled={!selected || value.trim() === ""}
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
