// Cliente da API (só no servidor): junta o token da sessão e converte erros RFC 7807
import { redirect } from "next/navigation";
import { API_URL } from "./config";
import { getSession } from "./session";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}

type Options = Omit<RequestInit, "body"> & { json?: unknown; body?: BodyInit };

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const session = await getSession();
  if (!session) redirect("/auth/login");

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${session.accessToken}`);
  headers.set("Accept", "application/json");
  let body = options.body;
  if (options.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.json);
  }

  const response = await fetch(`${API_URL}/api/v1${path}`, { ...options, headers, body, cache: "no-store" });
  if (response.status === 401) redirect("/auth/login");
  if (!response.ok) {
    let detail = "Ocorreu um erro. Tente de novo.";
    let fieldErrors: Record<string, string> = {};
    try {
      const problem = await response.json();
      detail = problem.detail ?? detail;
      fieldErrors = problem.errors ?? {};
    } catch {
      // resposta sem corpo JSON
    }
    throw new ApiError(response.status, detail, fieldErrors);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** Resultado das Server Actions usadas com useActionState. */
export type ActionState = {
  ok?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
  /** Muda a cada sucesso: serve de key para limpar formulários */
  key?: string;
};

/** Executa uma chamada à API numa Server Action e devolve o erro em vez de o lançar. */
export async function runAction(action: () => Promise<string | void>): Promise<ActionState> {
  try {
    const message = await action();
    return { ok: true, message: message ?? undefined, key: crypto.randomUUID() };
  } catch (error) {
    if (error instanceof ApiError) {
      return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
    }
    throw error;
  }
}
