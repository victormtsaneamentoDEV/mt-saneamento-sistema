import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pacotes TypeScript do próprio monorepo.
  transpilePackages: ["@mt-saneamento/regras", "@mt-saneamento/importacao"],
  // Leitor de Excel roda só no servidor, sem empacotar.
  serverExternalPackages: ["exceljs", "@react-pdf/renderer"],
  experimental: {
    // Tabelas da PAM têm ~0,7 MB; folga para arquivos maiores.
    serverActions: { bodySizeLimit: "8mb" },
  },
  poweredByHeader: false,
};

export default nextConfig;
