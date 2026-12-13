"use client";

import { useActionState, type ReactNode } from "react";
import type { ActionState } from "@/lib/api";
import { prepareUploads } from "@/lib/compress-image";
import { notify } from "./toaster";

/**
 * Formulário ligado a uma Server Action; o erro ou sucesso aparece numa mensagem flutuante.
 * Os campos ficam como filhos; o formulário é limpo depois de um sucesso.
 */
export function ActionForm({
  action,
  children,
  className,
  successMessage,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  successMessage?: string;
}) {
  const [, formAction] = useActionState(async (previous: ActionState, formData: FormData): Promise<ActionState> => {
    // Fotos reduzidas antes de sair do browser (limite de tamanho do pedido na Vercel)
    const error = await prepareUploads(formData);
    const result = error ? { error } : await action(previous, formData);
    notify(result, successMessage);
    return result;
  }, {});
  return (
    <form action={formAction} className={className}>
      {children}
    </form>
  );
}
