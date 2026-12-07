import { redirect } from "next/navigation";
import { buttonClass } from "@/components/ui";
import { getSession, homeFor } from "@/lib/session";

export default async function Home({ searchParams }: PageProps<"/">) {
  const session = await getSession();
  if (session) redirect(homeFor(session));
  const { erro } = await searchParams;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-semibold">Barbearia</h1>
      <p className="text-lg text-zinc-600 dark:text-zinc-400">
        Registe os atendimentos e as despesas e feche o mês com a divisão automática entre profissionais, sócios,
        despesas e renda.
      </p>
      {erro && <p className="text-sm text-red-600">Não foi possível iniciar sessão. Tente de novo.</p>}
      <a href="/auth/login" className={buttonClass("primary", "lg")}>
        Entrar
      </a>
    </main>
  );
}
