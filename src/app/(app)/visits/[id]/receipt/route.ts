// Abre a foto do comprovativo: pede à API um URL pré-assinado (válido por poucos minutos) e redirecciona para ele
import { NextResponse } from "next/server";
import { api } from "@/lib/api";

export async function GET(_: Request, { params }: RouteContext<"/visits/[id]/receipt">) {
  const { id } = await params;
  const { url } = await api<{ url: string }>(`/visits/${id}/receipt`);
  return NextResponse.redirect(url);
}
