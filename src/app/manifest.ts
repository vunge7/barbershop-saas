import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Barbearia e Salão — Gestão",
    short_name: "Gestão",
    description: "Atendimentos, despesas e fecho mensal da barbearia e salão de beleza",
    lang: "pt-AO",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f3f5",
    theme_color: "#f3f3f5",
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png" },
      { src: "/pwa-icon/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
