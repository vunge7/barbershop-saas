// Sessão do utilizador nas páginas e Server Actions (camada de acesso aos dados de autenticação)
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCESS_COOKIE, decodeJwt, isExpired, rolesOf, type Role } from "./tokens";

export type Session = {
  accessToken: string;
  userName: string;
  tenantId: string;
  roles: Role[];
};

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token || isExpired(token, 0)) return null;
  const claims = decodeJwt(token);
  if (!claims?.tenant_id) return null;
  return {
    accessToken: token,
    userName: claims.name ?? claims.preferred_username ?? "",
    tenantId: claims.tenant_id,
    roles: rolesOf(claims),
  };
}

/** Exige sessão (e, opcionalmente, um dos papéis); caso contrário redirecciona. */
export async function requireSession(allowed?: Role[]): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  if (allowed && !allowed.some((role) => session.roles.includes(role))) redirect("/");
  return session;
}

export function hasRole(session: Session, ...roles: Role[]) {
  return roles.some((role) => session.roles.includes(role));
}

/** Página inicial de cada papel. */
export function homeFor(session: Session): string {
  if (hasRole(session, "PARTNER")) return "/dashboard";
  if (hasRole(session, "MANAGER", "CASHIER")) return "/visits/new";
  if (hasRole(session, "PROFESSIONAL")) return "/me";
  return "/no-access";
}
