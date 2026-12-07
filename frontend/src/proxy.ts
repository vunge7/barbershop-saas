// Antes de cada página: renova o access token com o refresh token quando está a expirar
// e manda para o login quem tenta abrir uma área protegida sem sessão.
import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  ID_COOKIE,
  REFRESH_COOKIE,
  cookieOptions,
  isExpired,
  refreshTokens,
  tokenCookies,
} from "@/lib/tokens";

const PROTECTED = ["/dashboard", "/visits", "/expenses", "/settings", "/me"];

export async function proxy(request: NextRequest) {
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  if (access && !isExpired(access)) return NextResponse.next();

  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  if (refresh) {
    const tokens = await refreshTokens(refresh);
    if (tokens) {
      const fresh = tokenCookies(tokens);
      // Os componentes do servidor lêem os cookies do pedido: passam já a ver o token novo
      for (const cookie of fresh) request.cookies.set(cookie.name, cookie.value);
      const response = NextResponse.next({ request: { headers: request.headers } });
      for (const cookie of fresh) response.cookies.set(cookie.name, cookie.value, cookieOptions(cookie.maxAge));
      return response;
    }
  }

  const isProtected = PROTECTED.some((p) => request.nextUrl.pathname === p || request.nextUrl.pathname.startsWith(`${p}/`));
  const response = isProtected
    ? NextResponse.redirect(
        new URL(`/auth/login?returnTo=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`, request.url),
      )
    : NextResponse.next();
  if (access || refresh) {
    for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, ID_COOKIE]) response.cookies.delete(name);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|auth/|favicon.ico|manifest.webmanifest|pwa-icon/|icon|apple-icon).*)"],
};
