/**
 * Gera o SQL de carga dos clientes (idempotente pelo código antigo CLI-0001) e um relatório.
 *   npm run clientes -w @mt-saneamento/importacao -- --arquivo PLANILHA_COMERCIAL_UNIFICADA.xlsx --saida ../../dados/saida
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { transformarClientes } from "./clientes";
import { lerLinhasXlsx } from "./ler-linhas";

const arg = (n: string) => {
  const i = process.argv.indexOf(`--${n}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

async function main() {
  const arquivo = arg("arquivo");
  if (!arquivo) throw new Error("Informe --arquivo");
  const r = transformarClientes(await lerLinhasXlsx(arquivo, arg("aba") ?? "BASE_CLIENTES"));
  const saida = arg("saida") ?? "saida";
  await mkdir(saida, { recursive: true });
  const marca = "$json$";
  const json = JSON.stringify(r.clientes);
  if (json.includes(marca)) throw new Error("Conteúdo contém o delimitador.");
  const sql = [
    "insert into public.clientes (codigo_legado, razao_social, documento, contato, telefone, email, cidade, uf, vendedor_legado)",
    "select x.codigo_legado, x.razao_social, x.documento, x.contato, x.telefone, x.email, x.cidade, x.uf, x.vendedor_legado",
    `from jsonb_to_recordset(${marca}${json}${marca}::jsonb) as x(codigo_legado text, razao_social text, documento text, contato text,`,
    "  telefone text, email text, cidade text, uf text, vendedor_legado text)",
    "on conflict (codigo_legado) do nothing;",
    "",
  ].join("\n");
  await writeFile(join(saida, "carga-clientes.sql"), sql);
  const rel = [
    "# Relatório — importação de clientes",
    "",
    `- Clientes válidos: **${r.clientes.length}**`,
    `- Com CNPJ/CPF válido: ${r.clientes.filter((c) => c.documento).length}`,
    `- Com contato: ${r.clientes.filter((c) => c.contato).length} · telefone: ${r.clientes.filter((c) => c.telefone).length} · e-mail: ${r.clientes.filter((c) => c.email).length}`,
    `- Rejeitados: ${r.rejeitados.length}`,
    "",
    "## Rejeitados",
    ...r.rejeitados.map((x) => `- ${x.id}: ${x.motivo}`),
    "",
    "## Avisos",
    ...r.avisos.map((a) => `- ${a}`),
    "",
  ].join("\n");
  await writeFile(join(saida, "relatorio-clientes.md"), rel);
  console.log(JSON.stringify({ clientes: r.clientes.length, rejeitados: r.rejeitados.length, avisos: r.avisos.length }));
}

main().catch((e) => {
  console.error("ERRO:", e.message);
  process.exit(1);
});
