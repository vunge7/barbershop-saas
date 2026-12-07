"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLinks({ items }: { items: { href: string; label: string }[] }) {
  const pathname = usePathname();
  // O item activo é o de caminho mais longo que coincide com a página actual
  const active = items
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 pb-2" aria-label="Menu principal">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={clsx(
            "whitespace-nowrap rounded-lg px-3 py-1.5 text-sm",
            item.href === active
              ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
              : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
