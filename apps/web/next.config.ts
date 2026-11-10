import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O pacote de regras é TypeScript puro dentro do monorepo.
  transpilePackages: ["@mt-saneamento/regras"],
  poweredByHeader: false,
};

export default nextConfig;
