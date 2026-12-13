import { buttonClass } from "@/components/ui";

export default function NoAccess() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-4 bg-canvas p-6">
      <h1 className="text-[26px] font-extrabold tracking-tight">Sem acesso</h1>
      <p className="text-muted">
        O seu utilizador ainda não tem nenhum papel atribuído. Peça ao gerente ou a um sócio para o configurar.
      </p>
      <a href="/auth/logout" className={buttonClass("secondary", "lg")}>
        Sair
      </a>
    </main>
  );
}
