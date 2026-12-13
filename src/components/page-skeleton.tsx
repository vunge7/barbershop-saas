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
