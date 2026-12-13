"use client";

import { useActionState, useState } from "react";
import { buttonClass, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { notify } from "@/components/toaster";
import type { ActionState } from "@/lib/api";
import { voidVisit } from "./actions";

export function VoidVisit({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [, formAction] = useActionState(async (previous: ActionState, formData: FormData): Promise<ActionState> => {
    const result = await voidVisit(previous, formData);
    notify(result);
    return result;
  }, {});
  if (!open) {
    return (
      <button className={buttonClass("ghost", "sm")} onClick={() => setOpen(true)}>
        Anular
      </button>
    );
  }
  return (
    <form action={formAction} className="flex basis-full flex-wrap items-center gap-2 sm:basis-auto">
      <input type="hidden" name="id" value={id} />
      <input name="reason" placeholder="Motivo da anulação" className={inputClass} required autoFocus />
      <SubmitButton variant="danger" size="sm" pendingText="A anular…">
        Confirmar
      </SubmitButton>
      <button type="button" className={buttonClass("ghost", "sm")} onClick={() => setOpen(false)}>
        Cancelar
      </button>
    </form>
  );
}
