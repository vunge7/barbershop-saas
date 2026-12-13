import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // App totalmente autenticada: cada página lê a sessão no pedido, por isso não usamos Cache Components
  cacheComponents: false,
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
