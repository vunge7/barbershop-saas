import { Suspense, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { AppShellSkeleton } from "@/components/page-skeleton";
import { Toaster } from "@/components/toaster";
import { iconButtonClass } from "@/components/ui";
import { query } from "@/lib/api";
import { hasRole, requireSession, type Session } from "@/lib/session";
import { lookOf, type Me } from "@/lib/types";
import { NavLinks } from "./nav-links";

type NavItem = { href: string; label: string; icon: IconName };

function navFor(session: Session): NavItem[] {
  const items: NavItem[] = [];
  if (hasRole(session, "PARTNER", "MANAGER")) items.push({ href: "/dashboard", label: "Painel", icon: "home" });
  if (hasRole(session, "PARTNER", "MANAGER", "CASHIER")) {
    items.push({ href: "/visits/new", label: "Novo", icon: "plus" });
    items.push({ href: "/visits", label: "Atendimentos", icon: "scissors" });
  }
  if (hasRole(session, "PARTNER", "MANAGER")) items.push({ href: "/expenses", label: "Despesas", icon: "wallet" });
  // O caixa (CASHIER) abre e fecha o caixa do dia
  if (hasRole(session, "PARTNER", "MANAGER", "CASHIER")) items.push({ href: "/cash", label: "Caixa", icon: "coins" });
  if (hasRole(session, "PARTNER", "MANAGER")) items.push({ href: "/settings", label: "Cadastros", icon: "sliders" });
  if (hasRole(session, "PROFESSIONAL")) items.push({ href: "/me", label: "O meu mês", icon: "user" });
  return items;
}

// Saudação pela hora de Luanda
function greeting(): string {
  const hour = Number(new Intl.DateTimeFormat("pt-AO", { hour: "numeric", hourCycle: "h23", timeZone: "Africa/Luanda" }).format(new Date()));
  return hour < 12 ? "Bom dia" : hour < 19 ? "Boa tarde" : "Boa noite";
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  // O que depende da sessão chega por streaming; até lá mostra-se o esqueleto (a parte estática da rota)
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <AppFrame>{children}</AppFrame>
    </Suspense>
  );
}

async function AppFrame({ children }: { children: ReactNode }) {
  const session = await requireSession();
  const me = await query<Me>("/me");
  const items = navFor(session);

  return (
    // A aparência (barbearia ou salão) vem da empresa e muda os tokens de cor de tudo o que está dentro
    <div data-look={lookOf(me.tenant.businessType)} className="flex min-h-full flex-1 flex-col bg-canvas text-ink">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand-ink">
            {initials(me.name)}
          </span>
          <div className="min-w-0">
            <div className="truncate text-xs text-muted">{me.tenant.name}</div>
            <div className="truncate font-bold">
              {greeting()}, {me.name.split(" ")[0]}
            </div>
          </div>
        </div>
        {/* Link normal (sem prefetch) para a rota de logout */}
        <a href="/auth/logout" className={iconButtonClass} aria-label="Sair" title="Sair">
          <Icon name="logout" className="size-5" />
        </a>
      </header>
      {/* Espaço em baixo para o menu flutuante não tapar o conteúdo */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-2 pb-[calc(6.5rem+env(safe-area-inset-bottom))]">{children}</main>
      <NavLinks items={items} />
      <Toaster />
    </div>
  );
}
