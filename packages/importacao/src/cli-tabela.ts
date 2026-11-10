/**
 * Gera o SQL de carga de uma tabela de preços da PAM (idempotente: a mesma tabela não entra duas vezes).
 *
 *   npm run tabela -w @mt-saneamento/importacao -- --arquivo TP_GOMES...CIF-MT.xlsx --saida ../../dados/saida
 *   Angolini: --fornecedor ANGOLINI --arquivo aba.json [--emitida 2026-05-28]
 *   (abas antigas sem cabeçalho)  --arquivo linhas.json --emitida 2025-06-13 --modalidade CIF --nome "PAM - 13.06.25 - CIF"
 */
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { lerLinhasXlsx } from "./ler-linhas";
import { lerTabelaAngolini } from "./tabela-angolini";
import { lerTabelaPam, type Modalidade } from "./tabela-pam";

const arg = (n: string) => {
  const i = process.argv.indexOf(`--${n}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

/** Texto entre "dollar quotes" do PostgreSQL (não precisa escapar aspas). */
function dolar(s: string): string {
  const marca = "$json$";
  if (s.includes(marca)) throw new Error("Conteúdo contém o delimitador $json$.");
  return `${marca}${s}${marca}`;
}

async function main() {
  const arquivo = arg("arquivo");
  if (!arquivo) throw new Error("Informe --arquivo");
  const nome = basename(arquivo).replace(/^[0-9a-f]{8}-/, "");
  const linhas = arquivo.endsWith(".json")
    ? (JSON.parse(await readFile(arquivo, "utf8")) as unknown[][])
    : await lerLinhasXlsx(arquivo, arg("aba"));
  const fornecedor = (arg("fornecedor") ?? "PAM").toUpperCase();
  const ler = fornecedor === "ANGOLINI" ? lerTabelaAngolini : lerTabelaPam;
  const r = ler(linhas, {
    arquivo: arg("nome") ?? nome,
    emitidaEm: arg("emitida"),
    modalidade: arg("modalidade") as Modalidade | undefined,
    registro: arg("registro"),
  });
  const saida = arg("saida") ?? "saida";
  await mkdir(saida, { recursive: true });

  const registro = r.meta.registro.replace(/'/g, "''");
  const corpo = [
    "begin",
    "  if not exists (",
    "    select 1 from public.tabelas_preco t join public.marcas m on m.id = t.marca_id",
    `    where m.nome = '${r.meta.marca}' and t.modalidade = '${r.meta.modalidade}'`,
    `      and t.emitida_em = '${r.meta.emitida_em}' and t.registro = '${registro}'`,
    "  ) then",
    `    perform public.importar_tabela_preco(${dolar(JSON.stringify(r.meta))}::jsonb, ${dolar(JSON.stringify(r.itens))}::jsonb);`,
    "  end if;",
    "end",
  ].join("\n");
  const sql = `do ${"$"}${"$"}\n${corpo}\n${"$"}${"$"};\n`;

  const arq = join(saida, `tabela-${r.meta.marca}-${r.meta.modalidade}-${r.meta.emitida_em}${r.meta.registro ? `-${r.meta.registro}` : ""}.sql`);
  await writeFile(arq, sql);
  console.log(
    JSON.stringify({
      arquivo: nome,
      modalidade: r.meta.modalidade,
      emitida_em: r.meta.emitida_em,
      registro: r.meta.registro,
      itens: r.itens.length,
      avisos: r.avisos.length,
      rejeitadas: r.rejeitadas.length,
      exemplosRejeitadas: r.rejeitadas.slice(0, 3),
      sql: arq,
    }),
  );
}

main().catch((e) => {
  console.error("ERRO:", e.message);
  process.exit(1);
});
