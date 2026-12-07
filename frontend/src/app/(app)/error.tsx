"use client";

import { Alert, buttonClass } from "@/components/ui";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-3 py-10">
      <Alert>{error.message || "Ocorreu um erro inesperado."}</Alert>
      <button className={buttonClass("secondary")} onClick={reset}>
        Tentar de novo
      </button>
    </div>
  );
}
