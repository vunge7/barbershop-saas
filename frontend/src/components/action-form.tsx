"use client";

import { useActionState, type ReactNode } from "react";
import type { ActionState } from "@/lib/api";
import { Alert } from "./ui";

/**
 * Formulário ligado a uma Server Action com mensagens de erro/sucesso.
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
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className={className}>
      {children}
      {state.error && (
        <div className="mt-2 basis-full">
          <Alert>{state.error}</Alert>
        </div>
      )}
      {state.ok && (state.message || successMessage) && (
        <div className="mt-2 basis-full">
          <Alert tone="success">{state.message ?? successMessage}</Alert>
        </div>
      )}
    </form>
  );
}
