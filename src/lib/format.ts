// Formatação para pt-AO: valores sempre em Kz com separador de milhares

const kz = new Intl.NumberFormat("pt-AO", { style: "currency", currency: "AOA" });

/** "1500000.00" -> "1 500 000,00 Kz" */
export function formatKz(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  return kz.format(typeof value === "number" ? value : Number(value));
}

export function formatPercent(value: string | number): string {
  return `${Number(value).toLocaleString("pt-AO", { maximumFractionDigits: 2 })}%`;
}

const LUANDA = "Africa/Luanda";

export function formatDate(value: string): string {
  return new Date(value.length === 10 ? `${value}T12:00:00Z` : value).toLocaleDateString("pt-AO", { timeZone: LUANDA });
}

export function formatTime(value: string): string {
  return new Date(value).toLocaleTimeString("pt-AO", { timeZone: LUANDA, hour: "2-digit", minute: "2-digit" });
}

export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("pt-AO", { timeZone: LUANDA, dateStyle: "short", timeStyle: "short" });
}

/** Data de hoje em Luanda, YYYY-MM-DD */
export function today(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: LUANDA }).format(new Date());
}

/** Mês actual em Luanda, YYYY-MM */
export function currentPeriod(): string {
  return today().slice(0, 7);
}

/** "YYYY-MM-DD" mais n dias */
export function shiftDate(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export function shiftPeriod(period: string, months: number): string {
  const [year, month] = period.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + months, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Último dia do mês "YYYY-MM", como "YYYY-MM-DD" */
export function periodEnd(period: string): string {
  const [year, month] = period.split("-").map(Number);
  return `${period}-${String(new Date(Date.UTC(year, month, 0)).getUTCDate()).padStart(2, "0")}`;
}

export function periodLabel(period: string): string {
  const [year, month] = period.split("-").map(Number);
  const label = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("pt-AO", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function isPeriod(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function isDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export const PAYMENT_LABELS: Record<string, string> = {
  CASH: "Numerário",
  CARD: "Cartão",
  BANK_TRANSFER: "Transferência",
  MULTICAIXA_EXPRESS: "Multicaixa Express",
};

export const ENVELOPE_LABELS: Record<string, string> = {
  EXPENSES: "Despesas",
  RENT: "Renda",
  SALARIES: "Salários",
};

/** Destino de uma linha do fecho (SALARIES com profissional é o salário dessa pessoa) */
export const DESTINATION_LABELS: Record<string, string> = {
  PROFESSIONALS: "Profissional",
  SALARIES: "Salários",
  PARTNER: "Sócio",
  EXPENSES: "Envelope",
  RENT: "Envelope",
};

export const ROLE_LABELS: Record<string, string> = {
  PARTNER: "Sócio",
  MANAGER: "Gerente",
  CASHIER: "Caixa",
  PROFESSIONAL: "Profissional",
};

/** Estado do caixa de um dia */
export const CASH_STATUS_LABELS: Record<string, string> = {
  NOT_OPENED: "Por abrir",
  OPEN: "Aberto",
  CLOSED: "Fechado",
};

export const STATUS_LABELS: Record<string, string> = {
  OPEN: "Em aberto",
  PENDING_APPROVAL: "À espera de aprovação",
  CLOSED: "Fechado",
};
