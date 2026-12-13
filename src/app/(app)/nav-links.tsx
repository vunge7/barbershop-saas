"use client";

import clsx from "clsx";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icons";

/** Menu inferior flutuante: o item activo abre em pílula laranja com o nome */
export function NavLinks({ items }: { items: { href: string; label: string; icon: IconName }[] }) {
  const pathname = usePathname();
  // O item activo é o de caminho mais longo que coincide com a página actual
  const active = items
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav
      aria-label="Menu principal"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full bg-nav p-1.5 shadow-xl shadow-black/25">
        {items.map((item) => {
          const on = item.href === active;
          return (
            // prefetch completo: traz já os dados da página (cache privada), o clique abre sem esperar pelo servidor
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              aria-current={on ? "page" : undefined}
              className={clsx(
                "flex h-12 shrink-0 items-center justify-center gap-2 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                on ? "bg-brand px-4 text-white" : "w-12 text-white/60 hover:text-white",
              )}
            >
              <NavIcon name={item.icon} />
              {/* Em ecrãs estreitos o nome fica só para leitores de ecrã */}
              <span className={on ? "text-sm font-semibold max-[399px]:sr-only" : "sr-only"}>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** Ícone que pulsa enquanto a página clicada ainda não chegou (rede lenta, antes do prefetch acabar) */
function NavIcon({ name }: { name: IconName }) {
  const { pending } = useLinkStatus();
  // O atraso evita piscar quando a navegação é rápida
  return <Icon name={name} className={clsx("size-[22px] shrink-0", pending && "animate-pulse [animation-delay:100ms] text-white")} />;
}
