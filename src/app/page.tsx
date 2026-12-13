import type { Viewport } from "next";
import { redirect } from "next/navigation";
import { buttonClass } from "@/components/ui";
import { getSession, homeFor } from "@/lib/session";

// Barra de estado escura, a condizer com o fundo do ecrã de entrada
export const viewport: Viewport = { viewportFit: "cover", themeColor: "#1d1d21" };

// Lê a sessão para redireccionar quem já entrou: bloqueia no servidor em vez de mostrar a entrada por um instante
export const instant = false;

export default async function Home({ searchParams }: PageProps<"/">) {
  const session = await getSession();
  if (session) redirect(homeFor(session));
  const { erro } = await searchParams;

  return (
    <main className="relative flex flex-1 flex-col overflow-hidden bg-nav text-white">
      {/* Ainda não se sabe a empresa: os dois padrões, riscas do poste de barbeiro e ondas de cabelo do salão */}
      <div aria-hidden className="brand-motif absolute -top-24 -right-32 size-[28rem] rounded-full opacity-80" />
      <div aria-hidden data-look="salon" className="brand-motif absolute top-[18%] -left-44 size-[22rem] rounded-full opacity-70" />
      <div className="relative mx-auto flex w-full max-w-xl flex-1 flex-col justify-end gap-6 px-6 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
        <h1 className="text-[40px] leading-[1.05] font-extrabold tracking-tight">A sua barbearia ou salão, da cadeira ao fecho do mês</h1>
        <p className="text-base text-white/70">
          Registe os atendimentos e as despesas e feche o mês com a divisão automática entre profissionais, sócios,
          despesas e renda.
        </p>
        {erro && (
          <p role="alert" className="rounded-2xl bg-red-500/15 px-4 py-3 text-sm text-red-200">
            Não foi possível iniciar sessão. Tente de novo.
          </p>
        )}
        <a href="/auth/login" className={buttonClass("primary", "lg")}>
          Entrar
        </a>
      </div>
    </main>
  );
}
