import { formatarMoeda } from "@mt-saneamento/regras";
import type { ResumoImportacao } from "./resumo";
import type { DadosImportacao, Linha } from "./tipos";

const n = (v: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 }).format(v);
const esc = (s: string) => s.replace(/\|/g, "\\|");

/** Lê os totais que o painel do AppSheet mostra (aba Painel, colunas indicador/valor). */
export function totaisPainel(painel: Linha[]): Record<string, number> {
  const t: Record<string, number> = {};
  for (const l of painel) {
    const k = l["indicador"];
    const v = l["valor"];
    if (typeof k === "string" && typeof v === "number") t[k] = v;
  }
  return t;
}

function linhaComparacao(nome: string, planilha: number | undefined, sistema: number, moeda = false): string {
  const fmt = (v: number) => (moeda ? formatarMoeda(v) : n(v));
  if (planilha === undefined) return `| ${nome} | — | ${fmt(sistema)} | — |`;
  const ok = Math.abs(planilha - sistema) < (moeda ? 0.005 : 0.0005);
  return `| ${nome} | ${fmt(planilha)} | ${fmt(sistema)} | ${ok ? "✅ bate" : "⚠️ diferente"} |`;
}

export function gerarRelatorio(
  d: DadosImportacao,
  r: ResumoImportacao,
  painel: Record<string, number>,
  opcoes: { fonte: string; geradoEm: string; incluirListas: boolean },
): string {
  const L: string[] = [];
  L.push(`# Relatório de migração — estoque (AppSheet → sistema novo)`);
  L.push("");
  L.push(`- Fonte: \`${opcoes.fonte}\``);
  L.push(`- Gerado em: ${opcoes.geradoEm}`);
  L.push("");
  L.push("## 1. O que entrou");
  L.push("");
  L.push("| Item | Quantidade |");
  L.push("|---|---|");
  L.push(`| Produtos | ${r.produtos} (ativos: ${r.produtosAtivos}) |`);
  L.push(`| Categorias | ${r.categorias} |`);
  L.push(`| Marcas | ${d.marcas.join(", ")} |`);
  L.push(`| Movimentos de estoque inicial | ${r.movimentosIniciais} (${n(r.unidadesIniciais)} un.) |`);
  L.push(`| … dos quais vieram das colunas de contagem | ${n(r.unidadesContagem)} un. |`);
  L.push(`| Entradas | ${r.movimentosEntrada} (${n(r.unidadesEntrada)} un.) |`);
  L.push(`| Saídas | ${r.movimentosSaida} (${n(r.unidadesSaida)} un.) |`);
  L.push(`| Linhas rejeitadas | ${d.rejeicoes.length} |`);
  L.push("");

  L.push("## 2. Conferência com o painel da planilha");
  L.push("");
  L.push("O painel do AppSheet soma **só o estoque inicial** (aba Estoque_Inicial_Marca), sem as movimentações.");
  L.push("");
  L.push("| Indicador | Painel da planilha | Sistema novo (mesma conta) | |");
  L.push("|---|---|---|---|");
  L.push(linhaComparacao("Produtos ativos", painel["produtos_ativos"], r.produtosAtivos));
  L.push(linhaComparacao("Unidades em estoque", painel["unidades_total"], r.inicial.unidades));
  L.push(linhaComparacao("Valor em estoque (custo com IPI)", painel["valor_estoque"], r.inicial.valor, true));
  L.push(linhaComparacao("Produtos com estoque", painel["com_estoque"], r.inicial.comEstoque));
  L.push(linhaComparacao("Zerados", painel["zerados"], r.inicial.zerados));
  L.push(linhaComparacao("Sem valor unitário", painel["sem_valor_unitario"], r.semValor));
  L.push(linhaComparacao("Em revisão", painel["em_revisao"], r.emRevisao));
  L.push("");
  L.push("### Saldo real (inicial + contagens + entradas − saídas)");
  L.push("");
  L.push("| Indicador | Valor |");
  L.push("|---|---|");
  L.push(`| Unidades em estoque | **${n(r.atual.unidades)}** |`);
  L.push(`| Valor em estoque (custo com IPI) | **${formatarMoeda(r.atual.valor)}** |`);
  L.push(`| Produtos com estoque | ${r.atual.comEstoque} |`);
  L.push(`| Zerados | ${r.atual.zerados} |`);
  L.push(`| Para repor (saldo ≤ mínimo) | ${r.atual.repor} |`);
  L.push(`| Com saldo negativo (total ou em alguma marca) | ${r.atual.negativos} |`);
  L.push("");

  L.push("## 3. Inconsistências de estoque");
  L.push("");
  const neg = r.porProduto.filter((p) => p.status === "NEGATIVO" || p.marcaNegativa);
  if (!neg.length) L.push("Nenhuma. ✅");
  else {
    L.push("| Código | Produto | Saldo total | Por marca |");
    L.push("|---|---|---|---|");
    for (const p of neg)
      L.push(
        `| ${p.codigo} | ${esc(p.descricao)} | ${n(p.saldo)} | ${Object.entries(p.porMarca)
          .map(([m, q]) => `${m}: ${n(q)}`)
          .join(" · ")} |`,
      );
  }
  L.push("");

  L.push("## 4. Linhas rejeitadas");
  L.push("");
  if (!d.rejeicoes.length) L.push("Nenhuma. ✅");
  else {
    L.push("| Aba | Linha | ID | Motivo |");
    L.push("|---|---|---|---|");
    for (const x of d.rejeicoes) L.push(`| ${x.aba} | ${x.linha || "—"} | ${esc(x.id)} | ${esc(x.motivo)} |`);
  }
  L.push("");

  L.push("## 5. Avisos");
  L.push("");
  const grupos = new Map<string, string[]>();
  for (const a of d.avisos) grupos.set(a.tipo, [...(grupos.get(a.tipo) ?? []), a.detalhe]);
  if (!grupos.size) L.push("Nenhum.");
  for (const [tipo, itens] of grupos) {
    L.push(`**${tipo}** (${itens.length})`);
    L.push("");
    for (const i of itens) L.push(`- ${esc(i)}`);
    L.push("");
  }

  L.push("## 6. Pendências (vão para a fila de pendências do sistema)");
  L.push("");
  L.push(`- **Sem valor unitário:** ${r.semValor} produtos`);
  L.push(`- **Em revisão:** ${r.emRevisao} produtos`);
  L.push(`- **Sem estoque mínimo definido** (assumido 5): ${r.semMinimoDefinido} produtos`);
  L.push("");
  if (opcoes.incluirListas) {
    const sv = d.produtos.filter((p) => p.valorUnitario === null);
    const saldo = new Map(r.porProduto.map((p) => [p.codigo, p.saldo]));
    L.push(`### Produtos sem valor unitário (${sv.length})`);
    L.push("");
    L.push("| Código | Categoria | Descrição | Saldo |");
    L.push("|---|---|---|---|");
    for (const p of sv) L.push(`| ${p.codigo} | ${esc(p.categoria)} | ${esc(p.descricao)} | ${n(saldo.get(p.codigo) ?? 0)} |`);
    L.push("");
  }
  return L.join("\n");
}
