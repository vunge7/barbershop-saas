// Abre o recibo: pede à API um URL pré-assinado (válido por poucos minutos) e redirecciona para ele
import { NextResponse } from "next/server";
import { api } from "@/lib/api";

export async function GET(_: Request, { params }: RouteContext<"/expenses/[id]/receipt">) {
  const { id } = await params;
  const { url } = await api<{ url: string }>(`/expenses/${id}/receipt`);
  return NextResponse.redirect(url);
}
