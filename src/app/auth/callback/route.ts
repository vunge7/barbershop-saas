// Regresso do Keycloak: valida o state, troca o código por tokens e grava-os em cookies httpOnly
import { NextResponse, type NextRequest } from "next/server";
import { APP_URL } from "@/lib/config";
import { PKCE_COOKIE, cookieOptions, exchangeCode, tokenCookies } from "@/lib/tokens";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const saved = request.cookies.get(PKCE_COOKIE)?.value;
  let pkce: { state: string; verifier: string; returnTo: string } | null = null;
  try {
    pkce = saved ? JSON.parse(saved) : null;
  } catch {
    pkce = null;
  }

  const code = params.get("code");
  if (!pkce || !code || params.get("state") !== pkce.state) {
    return NextResponse.redirect(new URL("/?erro=login", APP_URL));
  }

  const tokens = await exchangeCode(code, pkce.verifier, `${APP_URL}/auth/callback`);
  if (!tokens) {
    return NextResponse.redirect(new URL("/?erro=login", APP_URL));
  }

  const response = NextResponse.redirect(new URL(pkce.returnTo, APP_URL));
  response.cookies.delete(PKCE_COOKIE);
  for (const cookie of tokenCookies(tokens)) {
    response.cookies.set(cookie.name, cookie.value, cookieOptions(cookie.maxAge));
  }
  return response;
}
