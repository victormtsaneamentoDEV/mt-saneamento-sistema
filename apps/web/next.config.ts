import path from "node:path";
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
  // Monorepo: rastrear arquivos a partir da raiz (node_modules fica lá).
  outputFileTracingRoot: path.join(__dirname, "../.."),
  // Arquivos que as bibliotecas carregam "por nome" em tempo de execução e o rastreador do Next não detecta.
  // Sem isto, na Vercel o PDF falha (fontes Helvetica do pdfkit) e o leitor de Excel também.
  outputFileTracingIncludes: {
    "/**": [
      "../../node_modules/pdfkit/js/**/*",
      "../../node_modules/generator-function/**/*",
      "../../node_modules/async-function/**/*",
      "../../node_modules/async-generator-function/**/*",
    ],
  },
  // Só para testar localmente como a Vercel empacota (arquivos rastreados): NEXT_STANDALONE=1 npm run build
  ...(process.env.NEXT_STANDALONE ? { output: "standalone" as const } : {}),
};

export default nextConfig;
