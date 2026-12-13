import clsx from "clsx";
import type { ReactNode } from "react";
import { formatKz } from "@/lib/format";

export function Card({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={clsx("rounded-3xl bg-surface p-4 sm:p-5", className)}>
      {(title || actions) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-[17px] font-bold tracking-tight">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <div className="flex flex-col items-start gap-1">
        <h1 className="text-[26px] leading-tight font-extrabold tracking-tight">{title}</h1>
        {subtitle && <div className="text-sm text-muted">{subtitle}</div>}
      </div>
      {actions}
    </div>
  );
}

/** Cartão escuro com o valor principal do ecrã (um por página) */
export function Highlight({ label, value, children }: { label: ReactNode; value: ReactNode; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-nav p-5 text-white">
      <div aria-hidden className="brand-motif absolute -top-12 -right-12 size-44 rounded-full" />
      <div className="relative">
        <div className="text-sm text-white/70">{label}</div>
        <div className="mt-1 text-[32px] leading-none font-extrabold tracking-tight tabular-nums">{value}</div>
        {children && <div className="mt-4">{children}</div>}
      </div>
    </section>
  );
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: "danger" | "success" }) {
  return (
    <div className="rounded-3xl bg-surface p-4">
      <div className="text-[13px] text-muted">{label}</div>
      <div
        className={clsx(
          "mt-1 text-xl font-bold tabular-nums",
          tone === "danger" && "text-red-600 dark:text-red-400",
          tone === "success" && "text-emerald-600 dark:text-emerald-400",
        )}
      >
        {value}
      </div>
    </div>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "success" | "warning" | "danger" | "info" }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        tone === "neutral" && "bg-field text-muted",
        tone === "success" && "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
        tone === "warning" && "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
        tone === "danger" && "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
        tone === "info" && "bg-brand-soft text-brand-ink",
      )}
    >
      {children}
    </span>
  );
}

export function Alert({ children, tone = "danger" }: { children: ReactNode; tone?: "danger" | "success" | "warning" }) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={clsx(
        "rounded-2xl px-4 py-3 text-sm",
        tone === "danger" && "bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-200",
        tone === "success" && "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200",
        tone === "warning" && "bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200",
      )}
    >
      {children}
    </div>
  );
}

export function buttonClass(variant: "primary" | "secondary" | "danger" | "ghost" = "primary", size: "sm" | "md" | "lg" = "md") {
  return clsx(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition active:scale-[0.98]",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50",
    size === "sm" && "h-9 px-3.5 text-sm",
    size === "md" && "h-11 px-5 text-[15px]",
    size === "lg" && "h-14 px-6 text-base",
    variant === "primary" && "bg-brand text-white hover:bg-brand-strong",
    variant === "secondary" && "bg-field text-ink hover:bg-line",
    variant === "danger" && "bg-red-600 text-white hover:bg-red-500",
    variant === "ghost" && "text-muted hover:bg-field hover:text-ink",
  );
}

/** Botão redondo só com ícone (setas, sair) */
export const iconButtonClass =
  "grid size-11 shrink-0 place-items-center rounded-full bg-surface text-ink transition hover:bg-field active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/** Opção escolhível (profissional, serviço, forma de pagamento) */
export function chipClass(selected: boolean) {
  return clsx(
    "rounded-2xl px-4 py-3 text-left text-sm transition active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
    selected ? "bg-brand text-white" : "bg-surface text-ink hover:ring-1 hover:ring-line",
  );
}

/** Separador em pílula (secções de uma página) */
export function pillClass(selected: boolean) {
  return clsx(
    "inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap transition",
    selected ? "bg-brand text-white" : "bg-surface text-muted hover:text-ink",
  );
}

export const inputClass =
  "h-12 w-full rounded-2xl border border-transparent bg-field px-4 text-base text-ink outline-none transition placeholder:text-muted focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand/15";

/** Campo de ficheiro (fotos de comprovativos): o botão do browser fica com o aspecto dos outros */
export const fileInputClass =
  "text-sm text-muted file:mr-3 file:h-10 file:rounded-full file:border-0 file:bg-field file:px-4 file:font-semibold file:text-ink";

export function Field({ label, error, children, hint }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-semibold">{label}</span>
      {children}
      {hint && !error && <span className="text-xs text-muted">{hint}</span>}
      {error && <span className="text-xs text-red-600 dark:text-red-400">{error}</span>}
    </label>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-muted">{children}</p>;
}

/** Opção "Em numerário": o movimento entra ou sai da gaveta do caixa do dia (envia inCash=true) */
export function InCashField({ label = "Em numerário", hint, defaultChecked }: { label?: string; hint?: string; defaultChecked?: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-field px-4 py-3 text-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand">
      <input type="checkbox" name="inCash" value="true" defaultChecked={defaultChecked} className="size-5 shrink-0 accent-brand" />
      <span>
        <span className="block font-semibold">{label}</span>
        <span className="block text-xs text-muted">{hint ?? "Conta na gaveta do caixa do dia."}</span>
      </span>
    </label>
  );
}

/** Linha de uma conta (rótulo e valor em Kz); valores negativos a vermelho */
export function CashRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className={clsx(strong && "font-semibold", Number(value) < 0 && "text-red-600 dark:text-red-400")}>{formatKz(value)}</dd>
    </div>
  );
}
