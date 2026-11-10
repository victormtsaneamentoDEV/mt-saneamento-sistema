import type { DadosImportacao } from "./tipos";

/** Literal SQL seguro (aspas simples duplicadas) ou NULL. */
export function lit(v: string | number | boolean | null | undefined): string {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new Error(`Número inválido para SQL: ${v}`);
    return String(v);
  }
  if (typeof v === "boolean") return v ? "true" : "false";
  return `'${v.replace(/'/g, "''")}'`;
}

function valores(linhas: string[][]): string {
  return linhas.map((l) => `  (${l.join(", ")})`).join(",\n");
}

/**
 * Gera o SQL da carga. É IDEMPOTENTE: rodar de novo não duplica nada.
 *  - produtos: upsert pelo `codigo` (atualiza descrição, categoria etc.);
 *  - custos: chave `origem_id` inclui o valor → se o valor mudou, entra uma nova linha no histórico;
 *  - movimentos: `origem_id` único → os que já existem são ignorados.
 */
export function gerarSql(d: DadosImportacao, opcoes: { fonte: string; vigenteDesde: string }): string {
  const partes: string[] = [];
  partes.push(`-- Carga gerada pelo importador em ${new Date().toISOString()}
-- Fonte: ${opcoes.fonte}
-- Idempotente: pode rodar quantas vezes quiser.
begin;
`);

  partes.push(`insert into public.marcas (nome) values
${valores(d.marcas.map((m) => [lit(m)]))}
on conflict (nome) do nothing;
`);

  partes.push(`insert into public.categorias (nome) values
${valores(d.categorias.map((c) => [lit(c)]))}
on conflict (nome) do nothing;
`);

  if (d.produtos.length) {
    partes.push(`insert into public.produtos
  (codigo, codigo_original, categoria_id, descricao, unidade, tipo, modelo, medida, dn, ativo, em_revisao, obs_revisao, estoque_minimo)
select v.codigo, v.codigo_original, c.id, v.descricao, v.unidade, v.tipo, v.modelo, v.medida, v.dn::int, v.ativo::boolean,
       v.em_revisao::boolean, v.obs_revisao, v.estoque_minimo::numeric
from (values
${valores(
  d.produtos.map((p) => [
    lit(p.codigo),
    lit(p.codigoOriginal),
    lit(p.categoria),
    lit(p.descricao),
    lit(p.unidade),
    lit(p.tipo),
    lit(p.modelo),
    lit(p.medida),
    lit(p.dn),
    lit(p.ativo),
    lit(p.emRevisao),
    lit(p.obsRevisao),
    lit(p.estoqueMinimo),
  ]),
)}
) as v(codigo, codigo_original, categoria, descricao, unidade, tipo, modelo, medida, dn, ativo, em_revisao, obs_revisao, estoque_minimo)
join public.categorias c on c.nome = v.categoria
on conflict (codigo) do update set
  codigo_original = excluded.codigo_original,
  categoria_id    = excluded.categoria_id,
  descricao       = excluded.descricao,
  unidade         = excluded.unidade,
  tipo            = excluded.tipo,
  modelo          = excluded.modelo,
  medida          = excluded.medida,
  dn              = excluded.dn,
  ativo           = excluded.ativo,
  em_revisao      = excluded.em_revisao,
  obs_revisao     = excluded.obs_revisao,
  estoque_minimo  = excluded.estoque_minimo
where (produtos.codigo_original, produtos.categoria_id, produtos.descricao, produtos.unidade, produtos.tipo, produtos.modelo,
       produtos.medida, produtos.dn, produtos.ativo, produtos.em_revisao, produtos.obs_revisao, produtos.estoque_minimo)
  is distinct from
      (excluded.codigo_original, excluded.categoria_id, excluded.descricao, excluded.unidade, excluded.tipo, excluded.modelo,
       excluded.medida, excluded.dn, excluded.ativo, excluded.em_revisao, excluded.obs_revisao, excluded.estoque_minimo);
`);
  }

  const comValor = d.produtos.filter((p) => p.valorUnitario !== null);
  if (comValor.length) {
    partes.push(`insert into public.custos (produto_id, marca_id, custo_com_ipi, fonte, vigente_desde, usuario_id, origem_id)
select p.id, null, v.custo::numeric, ${lit(`${opcoes.fonte} — Valor_Unitario`)}, ${lit(opcoes.vigenteDesde)}::timestamptz, null,
       'APPSHEET-VU:' || v.codigo || ':' || v.custo
from (values
${valores(comValor.map((p) => [lit(p.codigo), lit(p.valorUnitario)]))}
) as v(codigo, custo)
join public.produtos p on p.codigo = v.codigo
on conflict (origem_id) do nothing;
`);
  }

  if (d.movimentos.length) {
    partes.push(`insert into public.movimentos
  (produto_id, marca_id, tipo, quantidade, motivo, documento, observacoes, ocorrido_em, usuario_id, responsavel_legado, origem_id)
select p.id, m.id, v.tipo::public.tipo_movimento, v.quantidade::numeric, v.motivo, v.documento, v.observacoes,
       coalesce(v.ocorrido_em::timestamptz, ${lit(opcoes.vigenteDesde)}::timestamptz), null, v.responsavel, v.origem_id
from (values
${valores(
  d.movimentos.map((m) => [
    lit(m.origemId),
    lit(m.codigoProduto),
    lit(m.marca),
    lit(m.tipo),
    lit(m.quantidade),
    lit(m.motivo),
    lit(m.documento),
    lit(m.observacoes),
    lit(m.ocorridoEm),
    lit(m.responsavel),
  ]),
)}
) as v(origem_id, codigo, marca, tipo, quantidade, motivo, documento, observacoes, ocorrido_em, responsavel)
join public.produtos p on p.codigo = v.codigo
join public.marcas m on m.nome = v.marca
on conflict (origem_id) do nothing;
`);
  }

  partes.push("commit;\n");
  return partes.join("\n");
}
