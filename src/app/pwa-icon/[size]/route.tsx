// Ícones PWA: /pwa-icon/192, /pwa-icon/512 e /pwa-icon/maskable (512 com margem de segurança)
import { brandIcon } from "@/lib/brand-icon";

export function generateStaticParams() {
  return [{ size: "192" }, { size: "512" }, { size: "maskable" }];
}

export async function GET(_: Request, { params }: RouteContext<"/pwa-icon/[size]">) {
  const { size } = await params;
  if (size === "maskable") return brandIcon(512, 80);
  return brandIcon(size === "192" ? 192 : 512);
}
