/** Esqueleto mostrado enquanto a página nova chega do servidor (ficheiros loading.tsx) */
export function PageSkeleton() {
  return (
    <div aria-busy className="flex animate-pulse flex-col gap-4 motion-reduce:animate-none">
      <span className="sr-only">A carregar…</span>
      <div className="h-8 w-48 rounded-full bg-field" />
      <div className="h-32 rounded-3xl bg-nav/80" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-20 rounded-3xl bg-surface" />
        <div className="h-20 rounded-3xl bg-surface" />
      </div>
      <div className="flex flex-col gap-3 rounded-3xl bg-surface p-4 sm:p-5">
        <div className="h-5 w-40 rounded-full bg-field" />
        <div className="h-4 w-full rounded-full bg-field" />
        <div className="h-4 w-5/6 rounded-full bg-field" />
        <div className="h-4 w-2/3 rounded-full bg-field" />
      </div>
    </div>
  );
}

/** Esqueleto da app inteira (cabeçalho e página) enquanto a sessão e a empresa chegam do servidor */
export function AppShellSkeleton() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-canvas text-ink">
      <header className="mx-auto flex w-full max-w-5xl animate-pulse items-center gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2 motion-reduce:animate-none">
        <div className="size-11 shrink-0 rounded-full bg-field" />
        <div className="flex flex-col gap-2">
          <div className="h-3 w-24 rounded-full bg-field" />
          <div className="h-4 w-36 rounded-full bg-field" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-2">
        <PageSkeleton />
      </main>
    </div>
  );
}
