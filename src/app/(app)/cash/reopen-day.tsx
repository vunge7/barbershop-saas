"use client";

import { useActionState, useState } from "react";
import { buttonClass, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { notify } from "@/components/toaster";
import type { ActionState } from "@/lib/api";
import { reopenCashDay } from "./actions";

/** Reabrir um caixa fechado (gerente ou sócio), sempre com motivo */
export function ReopenDay({ date }: { date: string }) {
  const [open, setOpen] = useState(false);
  const [, formAction] = useActionState(async (previous: ActionState, formData: FormData): Promise<ActionState> => {
    const result = await reopenCashDay(previous, formData);
    notify(result);
    if (result.ok) setOpen(false);
    return result;
  }, {});
  if (!open) {
    return (
      <button className={buttonClass("secondary", "sm")} onClick={() => setOpen(true)}>
        Reabrir caixa
      </button>
    );
  }
  return (
    <form action={formAction} className="flex basis-full flex-wrap items-center gap-2">
      <input type="hidden" name="date" value={date} />
      <input name="reason" placeholder="Motivo da reabertura" maxLength={500} className={inputClass} required autoFocus />
      <SubmitButton variant="danger" size="sm" pendingText="A reabrir…">
        Confirmar
      </SubmitButton>
      <button type="button" className={buttonClass("ghost", "sm")} onClick={() => setOpen(false)}>
        Cancelar
      </button>
    </form>
  );
}
