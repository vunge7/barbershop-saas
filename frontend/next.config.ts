import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Saída autónoma para a imagem Docker (ver Dockerfile)
  output: "standalone",
  // App totalmente autenticada: cada página lê a sessão no pedido, por isso não usamos Cache Components
  cacheComponents: false,
  experimental: {
    // Fotos de recibos (até 10 MB) passam pelas Server Actions
    serverActions: { bodySizeLimit: "11mb" },
    proxyClientMaxBodySize: "11mb",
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
