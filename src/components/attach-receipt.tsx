"use client";

import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/api";
import { ActionForm } from "./action-form";
import { buttonClass } from "./ui";

/** Botão para juntar a foto do comprovativo depois de registado: abre a câmara e envia logo a foto escolhida */
export function AttachReceipt({ id, action }: { id: string; action: (state: ActionState, formData: FormData) => Promise<ActionState> }) {
  return (
    <ActionForm action={action}>
      <input type="hidden" name="id" value={id} />
      <PickPhoto />
    </ActionForm>
  );
}

function PickPhoto() {
  const { pending } = useFormStatus();
  return (
    <label className={`${buttonClass("secondary", "sm")} cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-brand`}>
      {pending ? "A enviar…" : "Anexar foto"}
      <input
        name="receipt"
        type="file"
        accept="image/*,application/pdf"
        capture="environment"
        disabled={pending}
        className="sr-only"
        onChange={(e) => e.currentTarget.files?.length && e.currentTarget.form?.requestSubmit()}
      />
    </label>
  );
}
