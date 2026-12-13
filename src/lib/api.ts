// Cliente da API (só no servidor): junta o token da sessão e converte erros RFC 7807
import { cacheLife, cacheTag, updateTag } from "next/cache";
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

/** Recursos da API usados como etiquetas de cache (primeiro segmento do caminho). */
export type Tag =
  | "me"
  | "visits"
  | "closings"
  | "reports"
  | "partners"
  | "expenses"
  | "expense-categories"
  | "envelopes"
  | "services"
  | "professionals"
  | "users"
  | "recurring-expenses"
  | "split-rules"
  | "advances"
  | "loans"
  | "cash-sessions";

const tagOf = (path: string) => path.split("?")[0].split("/")[1];

type Cached<T> = { ok: true; data: T } | { ok: false; status: number; message: string; fieldErrors: Record<string, string> };

// Cache privada: lê o token dos cookies, não fica guardada no servidor entre pedidos, só no browser durante o "stale".
// Os erros perdem a classe ao sair da cache, por isso a ApiError volta como valor.
async function cachedGet<T>(path: string): Promise<Cached<T>> {
  "use cache: private";
  cacheLife("session");
  cacheTag(tagOf(path));
  try {
    return { ok: true, data: await api<T>(path) };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return { ok: false, status: error.status, message: error.message, fieldErrors: error.fieldErrors };
  }
}

/** Leitura (GET) para as páginas, em cache por sessão. Os erros da API voltam a ser ApiError. */
export async function query<T>(path: string): Promise<T> {
  const result = await cachedGet<T>(path);
  if (!result.ok) throw new ApiError(result.status, result.message, result.fieldErrors);
  return result.data;
}

/** Invalida as leituras em cache dos recursos alterados (só em Server Actions). */
export function invalidate(...tags: Tag[]) {
  for (const tag of tags) updateTag(tag);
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
