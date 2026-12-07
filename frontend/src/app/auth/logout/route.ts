// Termina a sessão local e no Keycloak
import { NextResponse, type NextRequest } from "next/server";
import { APP_URL, KEYCLOAK_CLIENT_ID, KEYCLOAK_ISSUER } from "@/lib/config";
import { ACCESS_COOKIE, ID_COOKIE, REFRESH_COOKIE } from "@/lib/tokens";

export async function GET(request: NextRequest) {
  const idToken = request.cookies.get(ID_COOKIE)?.value;
  const url = new URL(`${KEYCLOAK_ISSUER}/protocol/openid-connect/logout`);
  url.searchParams.set("client_id", KEYCLOAK_CLIENT_ID);
  url.searchParams.set("post_logout_redirect_uri", `${APP_URL}/`);
  if (idToken) url.searchParams.set("id_token_hint", idToken);

  const response = NextResponse.redirect(url);
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, ID_COOKIE]) response.cookies.delete(name);
  return response;
}
