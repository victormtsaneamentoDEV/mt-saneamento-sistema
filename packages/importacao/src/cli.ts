/**
 * Importador do estoque (planilha "ESTOQUE MODELO APPSHEET").
 *
 * Uso:
 *   npm run importar -w @mt-saneamento/importacao -- --estoque caminho/planilha.xlsx --saida ../../dados/saida
 *
 * Gera:
 *   carga-estoque.sql        → rodar no banco (idempotente)
 *   relatorio-migracao.md    → o que entrou, o que foi rejeitado, pendências e conferência dos totais
 */
import { mkdir, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { gerarSql } from "./gerar-sql";
import { lerPlanilhaEstoque } from "./ler-planilha";
import { gerarRelatorio, totaisPainel } from "./relatorio";
import { resumir } from "./resumo";
import { transformarEstoque } from "./transformar";

function arg(nome: string): string | undefined {
  const i = process.argv.indexOf(`--${nome}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const estoque = arg("estoque");
  const saida = arg("saida") ?? "saida";
  if (!estoque) {
    console.error("Informe a planilha: --estoque caminho/ESTOQUE_MODELO_APPSHEET.xlsx");
    process.exit(1);
  }
  const fonte = basename(estoque).replace(/^[0-9a-f]{8}-/, "");
  const agora = new Date();
  const geradoEm = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", dateStyle: "short", timeStyle: "short" }).format(agora);

  const planilha = await lerPlanilhaEstoque(estoque);
  const dados = transformarEstoque(planilha);
  const resumo = resumir(dados);

  await mkdir(saida, { recursive: true });
  await writeFile(join(saida, "carga-estoque.sql"), gerarSql(dados, { fonte, vigenteDesde: agora.toISOString() }));
  await writeFile(
    join(saida, "relatorio-migracao.md"),
    gerarRelatorio(dados, resumo, totaisPainel(planilha.Painel), { fonte, geradoEm, incluirListas: true }),
  );
  await writeFile(join(saida, "resumo.json"), JSON.stringify({ ...resumo, porProduto: undefined }, null, 2));

  console.log(`Produtos: ${resumo.produtos} | Movimentos: ${dados.movimentos.length} | Rejeitadas: ${dados.rejeicoes.length}`);
  console.log(`Inicial (como no painel): ${resumo.inicial.unidades} un. / R$ ${resumo.inicial.valor.toFixed(2)}`);
  console.log(`Saldo real: ${resumo.atual.unidades} un. / R$ ${resumo.atual.valor.toFixed(2)}`);
  console.log(`Arquivos em: ${saida}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
