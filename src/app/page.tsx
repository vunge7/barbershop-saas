import clsx from "clsx";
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
    <main className="flex flex-1 overflow-hidden bg-nav text-white">
      <div className="mx-auto grid w-full max-w-5xl flex-1 grid-rows-[minmax(10rem,1fr)_auto] gap-10 px-6 pb-[max(2rem,env(safe-area-inset-bottom))] lg:grid-cols-[1fr_auto] lg:grid-rows-1 lg:gap-20 lg:px-10">
        {/* Ainda não se sabe a empresa: um poste para cada aparência, pendurados do topo do ecrã */}
        <div aria-hidden className="flex gap-5 lg:order-last lg:gap-7">
          <Pole look="barbershop" label="Barbearia" className="h-full" />
          <Pole look="salon" label="Salão" className="h-[72%]" />
        </div>

        <div className="flex flex-col justify-end gap-6 lg:pb-[max(4rem,env(safe-area-inset-bottom))]">
          <h1 className="max-w-[13ch] text-[44px] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance sm:text-[56px] lg:text-[64px]">
            A sua barbearia ou salão, da cadeira ao fecho do mês
          </h1>
          <p className="max-w-[42ch] text-[17px] leading-relaxed text-white/65">
            Registe os atendimentos e as despesas e feche o mês com a divisão automática entre profissionais, sócios,
            despesas e renda.
          </p>
          {erro && (
            <p role="alert" className="max-w-[42ch] rounded-2xl bg-red-500/15 px-4 py-3 text-sm text-red-200">
              Não foi possível iniciar sessão. Tente de novo.
            </p>
          )}
          <a href="/auth/login" className={clsx(buttonClass("primary", "lg"), "mt-2 sm:self-start sm:px-12")}>
            Entrar
          </a>
        </div>
      </div>
    </main>
  );
}

/** Poste de barbeiro (ou de salão): o padrão da aparência a rodar sobre branco, com brilho de cilindro */
function Pole({ look, label, className }: { look: "barbershop" | "salon"; label: string; className?: string }) {
  return (
    <div data-look={look} className={clsx("flex flex-col items-center gap-3", className)}>
      <div className="relative w-14 flex-1 overflow-hidden rounded-b-full bg-zinc-100 lg:w-24">
        <div className="pole absolute inset-0" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(0_0_0/0.5),rgb(255_255_255/0.3)_28%,transparent_55%,rgb(0_0_0/0.6))]" />
      </div>
      <span className="text-[13px] text-white/55">{label}</span>
    </div>
  );
}
