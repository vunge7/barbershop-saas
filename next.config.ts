import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // App autenticada: as leituras da API ficam em cache privada por sessão (só no browser), ver query() em src/lib/api.ts
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    // Dados da sessão: o browser reutiliza-os durante 1 minuto; as Server Actions invalidam-nos com updateTag
    session: { stale: 60, revalidate: 60, expire: 300 },
  },
  experimental: {
    // Recibos (até 4 MB, fotos já comprimidas no browser) passam pelas Server Actions; a Vercel aceita ~4,5 MB
    serverActions: { bodySizeLimit: "4.5mb" },
    proxyClientMaxBodySize: "4.5mb",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
