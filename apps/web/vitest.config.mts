import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // Os testes não precisam do CSS do Tailwind.
  css: { postcss: { plugins: [] } },
  // O PDF da proposta é escrito em JSX (React).
  esbuild: { jsx: "automatic" },
  test: { include: ["test/**/*.test.ts"] },
});
