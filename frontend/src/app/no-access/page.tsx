import { buttonClass } from "@/components/ui";

export default function NoAccess() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Sem acesso</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        O seu utilizador ainda não tem nenhum papel atribuído. Peça ao gerente ou a um sócio para o configurar.
      </p>
      <a href="/auth/logout" className={buttonClass("secondary")}>
        Sair
      </a>
    </main>
  );
}
