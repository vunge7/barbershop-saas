"use client";

import { ToastContainer, toast } from "react-toastify";
import type { ActionState } from "@/lib/api";

/** Contentor das mensagens: em cima, porque em baixo está o menu flutuante */
export function Toaster() {
  return (
    <ToastContainer
      position="top-center"
      autoClose={4000}
      newestOnTop
      closeOnClick
      theme="colored"
      style={{ top: "max(1rem, env(safe-area-inset-top))" }}
    />
  );
}

/** Mostra o resultado de uma Server Action (erro ou sucesso) numa mensagem flutuante. */
export function notify(state: ActionState, successMessage?: string) {
  if (state.error) toast.error(state.error);
  else if (state.ok && (state.message ?? successMessage)) toast.success(state.message ?? successMessage);
}
