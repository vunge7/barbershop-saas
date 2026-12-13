// Início do login: Authorization Code + PKCE (S256) no Keycloak
import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { APP_URL, KEYCLOAK_CLIENT_ID, KEYCLOAK_ISSUER } from "@/lib/config";
import { PKCE_COOKIE, cookieOptions } from "@/lib/tokens";

export async function GET(request: NextRequest) {
  const returnTo = safeReturnTo(request.nextUrl.searchParams.get("returnTo"));
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const state = randomBytes(16).toString("base64url");

  const url = new URL(`${KEYCLOAK_ISSUER}/protocol/openid-connect/auth`);
  url.search = new URLSearchParams({
    client_id: KEYCLOAK_CLIENT_ID,
    response_type: "code",
    scope: "openid",
    redirect_uri: `${APP_URL}/auth/callback`,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    ui_locales: "pt-BR",
  }).toString();

  const response = NextResponse.redirect(url);
  response.cookies.set(PKCE_COOKIE, JSON.stringify({ state, verifier, returnTo }), cookieOptions(600));
  return response;
}

/** Só caminhos internos, para não permitir redirecionamentos abertos. */
function safeReturnTo(value: string | null): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}
