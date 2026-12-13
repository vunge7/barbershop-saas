"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";
import { buttonClass } from "./ui";

export function SubmitButton({
  children,
  variant = "primary",
  size = "md",
  className,
  pendingText = "A guardar…",
  confirm,
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  className?: string;
  pendingText?: string;
  /** Pergunta mostrada antes de submeter (para acções que não se desfazem) */
  confirm?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={confirm ? (e) => !window.confirm(confirm) && e.preventDefault() : undefined}
      className={`${buttonClass(variant, size)} ${className ?? ""}`}
    >
      {pending ? pendingText : children}
    </button>
  );
}
