// Tokens OIDC guardados em cookies httpOnly. Usado pelo proxy, pelas rotas /auth e pelo servidor.
import { KEYCLOAK_CLIENT_ID, KEYCLOAK_INTERNAL_ISSUER, SECURE_COOKIES } from "./config";

export const ACCESS_COOKIE = "bs_at";
export const REFRESH_COOKIE = "bs_rt";
export const ID_COOKIE = "bs_it";
export const PKCE_COOKIE = "bs_pkce";

export const ROLES = ["PARTNER", "MANAGER", "CASHIER", "PROFESSIONAL"] as const;
export type Role = (typeof ROLES)[number];

export type TokenSet = {
  access_token: string;
  refresh_token?: string;
  id_token?: string;
  expires_in: number;
  refresh_expires_in?: number;
};

export type Claims = {
  sub: string;
  exp: number;
  name?: string;
  preferred_username?: string;
  email?: string;
  tenant_id?: string;
  realm_access?: { roles?: string[] };
};

/** Lê o conteúdo de um JWT sem validar a assinatura (a API valida-a em cada pedido). */
export function decodeJwt(token: string): Claims | null {
  try {
    const payload = token.split(".")[1];
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Claims;
  } catch {
    return null;
  }
}

export function isExpired(token: string, marginSeconds = 30): boolean {
  const claims = decodeJwt(token);
  return !claims || claims.exp * 1000 <= Date.now() + marginSeconds * 1000;
}

export function rolesOf(claims: Claims): Role[] {
  const roles = claims.realm_access?.roles ?? [];
  return ROLES.filter((role) => roles.includes(role));
}

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: SECURE_COOKIES,
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});

/** Cookies a gravar a partir de uma resposta do endpoint de tokens. */
export function tokenCookies(tokens: TokenSet): { name: string; value: string; maxAge: number }[] {
  const refreshMaxAge = tokens.refresh_expires_in && tokens.refresh_expires_in > 0 ? tokens.refresh_expires_in : 8 * 3600;
  const cookies = [{ name: ACCESS_COOKIE, value: tokens.access_token, maxAge: tokens.expires_in }];
  if (tokens.refresh_token) cookies.push({ name: REFRESH_COOKIE, value: tokens.refresh_token, maxAge: refreshMaxAge });
  if (tokens.id_token) cookies.push({ name: ID_COOKIE, value: tokens.id_token, maxAge: refreshMaxAge });
  return cookies;
}

async function tokenRequest(body: Record<string, string>): Promise<TokenSet | null> {
  const response = await fetch(`${KEYCLOAK_INTERNAL_ISSUER}/protocol/openid-connect/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: KEYCLOAK_CLIENT_ID, ...body }),
    cache: "no-store",
  });
  if (!response.ok) return null;
  return (await response.json()) as TokenSet;
}

export function exchangeCode(code: string, verifier: string, redirectUri: string) {
  return tokenRequest({ grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: redirectUri });
}

export function refreshTokens(refreshToken: string) {
  return tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken });
}
