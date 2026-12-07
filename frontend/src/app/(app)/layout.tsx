import Link from "next/link";
import { api } from "@/lib/api";
import { ROLE_LABELS } from "@/lib/format";
import { hasRole, requireSession, type Session } from "@/lib/session";
import type { Me } from "@/lib/types";
import { NavLinks } from "./nav-links";

type NavItem = { href: string; label: string };

function navFor(session: Session): NavItem[] {
  const items: NavItem[] = [];
  if (hasRole(session, "PARTNER", "MANAGER")) items.push({ href: "/dashboard", label: "Painel" });
  if (hasRole(session, "PARTNER", "MANAGER", "CASHIER")) {
    items.push({ href: "/visits/new", label: "Novo atendimento" });
    items.push({ href: "/visits", label: "Atendimentos" });
  }
  if (hasRole(session, "PARTNER", "MANAGER")) {
    items.push({ href: "/expenses", label: "Despesas" });
    items.push({ href: "/settings", label: "Cadastros" });
  }
  if (hasRole(session, "PROFESSIONAL")) items.push({ href: "/me", label: "O meu mês" });
  return items;
}

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const session = await requireSession();
  const me = await api<Me>("/me");
  const items = navFor(session);

  return (
    <div className="flex min-h-full flex-1 flex-col bg-zinc-50 dark:bg-zinc-950">
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2">
          <Link href="/" className="font-semibold">
            {me.tenant.name}
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-zinc-500 sm:inline">
              {me.name} · {me.roles.map((r) => ROLE_LABELS[r] ?? r).join(", ")}
            </span>
            {/* Link normal (sem prefetch) para a rota de logout */}
            <a href="/auth/logout" className="text-zinc-600 underline-offset-2 hover:underline dark:text-zinc-300">
              Sair
            </a>
          </div>
        </div>
        <NavLinks items={items} />
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-4">{children}</main>
    </div>
  );
}
