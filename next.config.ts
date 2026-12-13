import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // App autenticada: as leituras da API ficam em cache privada por sessão (só no browser), ver query() em src/lib/api.ts
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    // Dados da sessão: o browser reutiliza-os durante 5 minutos (o mínimo para entrarem no prefetch das páginas);
    // as Server Actions invalidam-nos logo com updateTag, por isso só se espera pelos 5 minutos quando outra pessoa altera dados
    session: { stale: 300, revalidate: 300, expire: 3600 },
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
