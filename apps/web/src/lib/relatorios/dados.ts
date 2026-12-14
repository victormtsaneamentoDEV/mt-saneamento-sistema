import "server-only";
import { formatarNumeroProposta } from "@mt-saneamento/regras";
import { NOME_ETAPA, type Etapa } from "../pedidos";
import { veCusto, type Papel } from "../papeis";
import { clienteServidor } from "../supabase/servidor";
import { montarRelatorio, nomeArquivo, type Coluna, type Linha, type Relatorio } from "./modelo";

export type TipoRelatorio = "estoque" | "estoque_dn" | "compra" | "encomendar" | "movimentacoes" | "inventario" | "vendas" | "receber" | "resumo";

export interface Parametros {
  categoria?: number | null;
  comSaldo?: boolean;
  de?: string;
  ate?: string;
  tipoMov?: string;
  inventario?: number | null;
}

interface Quem {
  papel: Papel;
  nome: string;
}

/** Quem pode tirar cada relatório (mesmas regras das telas). */
export function podeRelatorio(tipo: TipoRelatorio, papel: Papel): boolean {
  switch (tipo) {
    case "vendas":
      return veCusto(papel) || papel === "financeiro";
    case "receber":
      return ["admin", "gerente", "vendas", "financeiro", "leitura"].includes(papel);
    default:
      return true;
  }
}

const NOME_TIPO_MOV: Record<string, string> = {
  INICIAL: "Estoque inicial",
  ENTRADA: "Entrada",
  SAIDA: "Saída",
  AJUSTE_ENTRADA: "Ajuste (+)",
  AJUSTE_SAIDA: "Ajuste (-)",
  TRANSF_ENTRADA: "Transferência (+)",
  TRANSF_SAIDA: "Transferência (-)",
};
const SAI = new Set(["SAIDA", "AJUSTE_SAIDA", "TRANSF_SAIDA"]);
const br = (iso: string) => iso.split("-").reverse().join("/");

/** Lê todas as páginas (a API devolve no máximo 1000 linhas por vez). */
async function todas<T>(pagina: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await pagina(de, de + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}

async function nomesCategorias() {
  const supabase = await clienteServidor();
  const { data } = await supabase.from("categorias").select("id, nome");
  return new Map((data ?? []).map((c) => [c.id, c.nome]));
}

function base(titulo: string, filtros: string[], colunas: Coluna[], quem: Quem, notas?: string[]) {
  const agora = new Date();
  return { titulo, filtros, colunas, notas, geradoEm: agora, geradoPor: quem.nome, arquivo: nomeArquivo(titulo, agora) };
}

/* ------------------------------------------------ Estoque por categoria ------------------------------------------------ */

async function estoque(p: Parametros, quem: Quem): Promise<Relatorio> {
  const supabase = await clienteServidor();
  const custo = veCusto(quem.papel);
  const itens = await todas((de, ate) => {
    let q = supabase
      .rpc("buscar_estoque", { categoria_filtro: p.categoria ?? undefined })
      .order("categoria")
      .order("dn", { nullsFirst: false })
      .order("descricao");
    if (p.comSaldo) q = q.neq("saldo", 0);
    return q.range(de, ate);
  });
  const filtros = [p.categoria ? `Categoria: ${(await nomesCategorias()).get(p.categoria) ?? p.categoria}` : "Todas as categorias"];
  if (p.comSaldo) filtros.push("Só produtos com saldo");
  const colunas: Coluna[] = [
    { chave: "codigo", rotulo: "Código", tipo: "texto", peso: 9 },
    { chave: "descricao", rotulo: "Descrição", tipo: "texto", peso: 34 },
    { chave: "unidade", rotulo: "Un.", tipo: "texto", peso: 4 },
    { chave: "marcas", rotulo: "Saldo por marca", tipo: "texto", peso: 18 },
    { chave: "saldo", rotulo: "Saldo", tipo: "qtd", peso: 7, somar: true },
    { chave: "minimo", rotulo: "Mín.", tipo: "qtd", peso: 5 },
    { chave: "status", rotulo: "Situação", tipo: "texto", peso: 8 },
    ...(custo
      ? ([
          { chave: "unitario", rotulo: "Custo unit.", tipo: "moeda", peso: 10 },
          { chave: "valor", rotulo: "Valor total", tipo: "moeda", peso: 11, somar: true },
        ] as Coluna[])
      : []),
  ];
  const linhas: Linha[] = itens.map((e) => ({
    categoria: e.categoria ?? "SEM CATEGORIA",
    codigo: e.codigo,
    descricao: e.descricao,
    unidade: e.unidade,
    marcas: Object.entries((e.por_marca ?? {}) as Record<string, number>)
      .filter(([, q]) => Number(q) !== 0)
      .map(([m, q]) => `${m} ${String(q).replace(".", ",")}`)
      .join(" · "),
    saldo: Number(e.saldo ?? 0),
    minimo: e.estoque_minimo === null ? null : Number(e.estoque_minimo),
    status: e.status,
    unitario: e.valor_unitario === null ? null : Number(e.valor_unitario),
    valor: e.valor_total === null ? null : Number(e.valor_total),
  }));
  const notas = custo ? ["Valor = saldo × custo com IPI vigente do produto (o mesmo do painel)."] : undefined;
  return montarRelatorio(base("Estoque por categoria", filtros, colunas, quem, notas), linhas, { agruparPor: "categoria" });
}

/* ------------------------------------------------ Estoque por categoria e DN (resumo) ------------------------------------------------ */

/** Uma linha por DN dentro de cada categoria: quantos produtos, quantidade em estoque e valor. */
async function estoqueDn(p: Parametros, quem: Quem): Promise<Relatorio> {
  const supabase = await clienteServidor();
  const custo = veCusto(quem.papel);
  const itens = await todas((de, ate) => {
    let q = supabase.rpc("buscar_estoque", { categoria_filtro: p.categoria ?? undefined }).order("categoria").order("descricao");
    if (p.comSaldo) q = q.neq("saldo", 0);
    return q.range(de, ate);
  });
  type Acc = { categoria: string; dn: string; ordem: number; produtos: number; comSaldo: number; unidades: Set<string>; qtd: number; valor: number | null };
  const mapa = new Map<string, Acc>();
  for (const e of itens) {
    const categoria = e.categoria ?? "SEM CATEGORIA";
    // DN do cadastro; sem DN, usa a medida (reduções: "80X50" → "DN 80 × 50").
    const med = (e.medida ?? "").trim().toUpperCase();
    const mm = /^(\d+)\s*X\s*(\d+)$/.exec(med);
    const dn =
      e.dn !== null && e.dn !== undefined ? `DN ${Number(e.dn)}` : mm ? `DN ${mm[1]} × ${mm[2]}` : med ? (/^DN/.test(med) ? med : `DN ${med}`) : "Sem DN";
    const ordem = e.dn !== null && e.dn !== undefined ? Number(e.dn) : mm ? Number(mm[1]) + Number(mm[2]) / 10000 : Infinity;
    const k = `${categoria}|${dn}`;
    const a = mapa.get(k) ?? { categoria, dn, ordem, produtos: 0, comSaldo: 0, unidades: new Set<string>(), qtd: 0, valor: null };
    a.produtos++;
    if (Number(e.saldo ?? 0) > 0) a.comSaldo++;
    if (e.unidade) a.unidades.add(e.unidade);
    a.qtd += Number(e.saldo ?? 0);
    if (e.valor_total !== null && e.valor_total !== undefined) a.valor = (a.valor ?? 0) + Number(e.valor_total);
    mapa.set(k, a);
  }
  const linhas: Linha[] = [...mapa.values()]
    .sort((x, y) => x.categoria.localeCompare(y.categoria) || x.ordem - y.ordem || x.dn.localeCompare(y.dn))
    .map((a) => ({
      categoria: a.categoria,
      dn: a.dn,
      produtos: a.produtos,
      com_saldo: a.comSaldo,
      unidade: [...a.unidades].join("/"),
      quantidade: Math.round(a.qtd * 1000) / 1000,
      valor: a.valor === null ? null : Math.round(a.valor * 100) / 100,
    }));
  const colunas: Coluna[] = [
    { chave: "dn", rotulo: "DN", tipo: "texto", peso: 14 },
    { chave: "produtos", rotulo: "Produtos", tipo: "inteiro", peso: 8, somar: true },
    { chave: "com_saldo", rotulo: "Com saldo", tipo: "inteiro", peso: 8, somar: true },
    { chave: "unidade", rotulo: "Un.", tipo: "texto", peso: 6 },
    { chave: "quantidade", rotulo: "Quantidade", tipo: "qtd", peso: 10, somar: true },
    ...(custo ? ([{ chave: "valor", rotulo: "Valor (custo c/ IPI)", tipo: "moeda", peso: 14, somar: true }] as Coluna[]) : []),
  ];
  const filtros = [p.categoria ? `Categoria: ${(await nomesCategorias()).get(p.categoria) ?? p.categoria}` : "Todas as categorias"];
  if (p.comSaldo) filtros.push("Só produtos com saldo");
  const notas = [
    "Uma linha por DN em cada categoria, com subtotal da categoria e total geral.",
    ...(custo ? ["Valor = saldo × custo com IPI vigente de cada produto (o mesmo do painel e do relatório detalhado)."] : []),
    "A quantidade soma unidades iguais (UN, M ou MM) de cada DN; quando há mais de uma unidade no mesmo DN, aparecem as duas em \"Un.\".",
  ];
  return montarRelatorio(base("Estoque por categoria e DN", filtros, colunas, quem, notas), linhas, { agruparPor: "categoria" });
}

/* ------------------------------------------------ Compra sugerida ------------------------------------------------ */

async function compra(p: Parametros, quem: Quem): Promise<Relatorio> {
  const supabase = await clienteServidor();
  const custo = veCusto(quem.papel);
  const [itens, disp] = await Promise.all([
    todas((de, ate) => supabase.rpc("buscar_estoque", { categoria_filtro: p.categoria ?? undefined }).gt("estoque_minimo", 0).order("categoria").order("descricao").range(de, ate)),
    todas((de, ate) => supabase.from("disponibilidade").select("produto_id, reservado").gt("reservado", 0).range(de, ate)),
  ]);
  const reservado = new Map<string, number>();
  for (const d of disp) reservado.set(d.produto_id!, (reservado.get(d.produto_id!) ?? 0) + Number(d.reservado));
  const linhas: Linha[] = [];
  for (const e of itens) {
    const saldo = Number(e.saldo ?? 0);
    const res = reservado.get(e.id!) ?? 0;
    const disponivel = saldo - res;
    const minimo = Number(e.estoque_minimo);
    if (disponivel > minimo) continue;
    // Sugestão: repor até o DOBRO do mínimo (UN sempre inteiro).
    let sugerido = 2 * minimo - disponivel;
    if (e.unidade === "UN") sugerido = Math.ceil(sugerido);
    linhas.push({
      categoria: e.categoria ?? "SEM CATEGORIA",
      codigo: e.codigo,
      descricao: e.descricao,
      unidade: e.unidade,
      saldo,
      reservado: res || null,
      disponivel,
      minimo,
      sugerido,
      unitario: e.valor_unitario === null ? null : Number(e.valor_unitario),
      estimado: e.valor_unitario === null ? null : Math.round(sugerido * Number(e.valor_unitario) * 100) / 100,
    });
  }
  const colunas: Coluna[] = [
    { chave: "codigo", rotulo: "Código", tipo: "texto", peso: 9 },
    { chave: "descricao", rotulo: "Descrição", tipo: "texto", peso: 36 },
    { chave: "unidade", rotulo: "Un.", tipo: "texto", peso: 4 },
    { chave: "saldo", rotulo: "Saldo", tipo: "qtd", peso: 7 },
    { chave: "reservado", rotulo: "Reservado", tipo: "qtd", peso: 7 },
    { chave: "disponivel", rotulo: "Disponível", tipo: "qtd", peso: 7 },
    { chave: "minimo", rotulo: "Mínimo", tipo: "qtd", peso: 6 },
    { chave: "sugerido", rotulo: "Comprar", tipo: "qtd", peso: 7, somar: true },
    ...(custo
      ? ([
          { chave: "unitario", rotulo: "Custo unit.", tipo: "moeda", peso: 10 },
          { chave: "estimado", rotulo: "Custo estimado", tipo: "moeda", peso: 11, somar: true },
        ] as Coluna[])
      : []),
  ];
  const filtros = [p.categoria ? `Categoria: ${(await nomesCategorias()).get(p.categoria) ?? p.categoria}` : "Todas as categorias"];
  const notas = [
    "Entra quem tem estoque mínimo cadastrado e disponível (saldo - reservado para pedidos) igual ou abaixo do mínimo.",
    "Comprar = quantidade para chegar ao dobro do mínimo (2 × mínimo - disponível).",
  ];
  return montarRelatorio(base("Compra sugerida", filtros, colunas, quem, notas), linhas, { agruparPor: "categoria" });
}

/* ------------------------------------------------ Itens a encomendar (pedidos) ------------------------------------------------ */

async function encomendar(_p: Parametros, quem: Quem): Promise<Relatorio> {
  const supabase = await clienteServidor();
  const peds = await todas((de, ate) =>
    supabase.from("pedidos").select("id, numero, cliente_nome, etapa, prazo_entrega").in("etapa", ["VENDIDO", "CONFERENCIA", "FABRICACAO", "PALETIZADO", "CONFIRMADO", "PAGO"]).order("numero").range(de, ate),
  );
  const porId = new Map(peds.map((x) => [x.id, x]));
  const itens = peds.length
    ? await todas((de, ate) =>
        supabase.from("pedido_itens").select("pedido_id, descricao, unidade, quantidade, situacao").in("pedido_id", [...porId.keys()]).in("situacao", ["ENCOMENDAR", "FABRICAR"]).order("pedido_id").order("ordem").range(de, ate),
      )
    : [];
  const linhas: Linha[] = itens.map((i) => {
    const pd = porId.get(i.pedido_id)!;
    return {
      situacao: i.situacao === "FABRICAR" ? "Fabricar" : "Encomendar",
      pedido: pd.numero,
      cliente: pd.cliente_nome,
      etapa: NOME_ETAPA[pd.etapa as Etapa],
      prazo: pd.prazo_entrega,
      descricao: i.descricao,
      unidade: i.unidade,
      quantidade: Number(i.quantidade),
    };
  });
  linhas.sort((a, b) => String(a.situacao).localeCompare(String(b.situacao)));
  const colunas: Coluna[] = [
    { chave: "pedido", rotulo: "Pedido", tipo: "inteiro", peso: 6 },
    { chave: "cliente", rotulo: "Cliente", tipo: "texto", peso: 20 },
    { chave: "etapa", rotulo: "Etapa", tipo: "texto", peso: 9 },
    { chave: "prazo", rotulo: "Entrega", tipo: "data", peso: 8 },
    { chave: "descricao", rotulo: "Descrição", tipo: "texto", peso: 36 },
    { chave: "quantidade", rotulo: "Qtd.", tipo: "qtd", peso: 6 },
    { chave: "unidade", rotulo: "Un.", tipo: "texto", peso: 4 },
  ];
  return montarRelatorio(base("Itens a encomendar e fabricar", ["Pedidos em andamento (até Pago)"], colunas, quem), linhas, { agruparPor: "situacao" });
}

/* ------------------------------------------------ Movimentações ------------------------------------------------ */

function periodo(p: Parametros): { de: string; ate: string } {
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cuiaba" }).format(new Date());
  const ok = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null);
  const ate = ok(p.ate) ?? hoje;
  const de = ok(p.de) ?? `${ate.slice(0, 8)}01`;
  return de <= ate ? { de, ate } : { de: ate, ate: de };
}

/** Início do dia em Cuiabá (UTC−4, sem horário de verão) como ISO. */
const inicioDia = (d: string) => `${d}T00:00:00-04:00`;
const diaSeguinte = (d: string) => {
  const [a, m, dd] = d.split("-").map(Number);
  return new Date(Date.UTC(a!, m! - 1, dd! + 1)).toISOString().slice(0, 10);
};

async function movimentacoes(p: Parametros, quem: Quem): Promise<Relatorio> {
  const supabase = await clienteServidor();
  const { de, ate } = periodo(p);
  const [movs, { data: nomes }, { data: marcas }] = await Promise.all([
    todas((a, b) => {
      let q = supabase
        .from("movimentos")
        .select("ocorrido_em, tipo, quantidade, motivo, documento, usuario_id, responsavel_legado, marca_id, produtos!inner(codigo, descricao, unidade, categoria_id)")
        .gte("ocorrido_em", inicioDia(de))
        .lt("ocorrido_em", inicioDia(diaSeguinte(ate)))
        .order("ocorrido_em")
        .order("id");
      if (p.tipoMov === "ENTRADAS") q = q.in("tipo", ["ENTRADA", "AJUSTE_ENTRADA", "TRANSF_ENTRADA", "INICIAL"]);
      if (p.tipoMov === "SAIDAS") q = q.in("tipo", ["SAIDA", "AJUSTE_SAIDA", "TRANSF_SAIDA"]);
      if (p.categoria) q = q.eq("produtos.categoria_id", p.categoria);
      return q.range(a, b);
    }),
    supabase.rpc("nomes_usuarios"),
    supabase.from("marcas").select("id, nome"),
  ]);
  const nome = new Map((nomes ?? []).map((x) => [x.id, x.nome]));
  const marca = new Map((marcas ?? []).map((x) => [x.id, x.nome]));
  const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cuiaba" });
  const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", hour: "2-digit", minute: "2-digit" });
  const linhas: Linha[] = movs.map((m) => {
    const sai = SAI.has(m.tipo);
    const q = Number(m.quantidade);
    const d = new Date(m.ocorrido_em);
    return {
      dia: dia.format(d),
      hora: hora.format(d),
      tipo: NOME_TIPO_MOV[m.tipo] ?? m.tipo,
      codigo: m.produtos.codigo,
      descricao: m.produtos.descricao,
      marca: marca.get(m.marca_id) ?? "",
      entrada: sai ? null : q,
      saida: sai ? q : null,
      unidade: m.produtos.unidade,
      motivo: [m.motivo, m.documento ? `Doc. ${m.documento}` : null].filter(Boolean).join(" · "),
      quem: (m.usuario_id ? nome.get(m.usuario_id) : null) ?? m.responsavel_legado ?? "",
    };
  });
  const colunas: Coluna[] = [
    { chave: "dia", rotulo: "Data", tipo: "data", peso: 7 },
    { chave: "hora", rotulo: "Hora", tipo: "texto", peso: 4 },
    { chave: "tipo", rotulo: "Tipo", tipo: "texto", peso: 9 },
    { chave: "codigo", rotulo: "Código", tipo: "texto", peso: 8 },
    { chave: "descricao", rotulo: "Descrição", tipo: "texto", peso: 26 },
    { chave: "marca", rotulo: "Marca", tipo: "texto", peso: 7 },
    { chave: "entrada", rotulo: "Entrada", tipo: "qtd", peso: 6, somar: true },
    { chave: "saida", rotulo: "Saída", tipo: "qtd", peso: 6, somar: true },
    { chave: "unidade", rotulo: "Un.", tipo: "texto", peso: 4 },
    { chave: "motivo", rotulo: "Motivo / documento", tipo: "texto", peso: 18 },
    { chave: "quem", rotulo: "Quem", tipo: "texto", peso: 9 },
  ];
  const filtros = [`Período: ${br(de)} a ${br(ate)}`];
  if (p.tipoMov === "ENTRADAS") filtros.push("Só entradas");
  if (p.tipoMov === "SAIDAS") filtros.push("Só saídas");
  if (p.categoria) filtros.push(`Categoria: ${(await nomesCategorias()).get(p.categoria) ?? p.categoria}`);
  return montarRelatorio(base("Movimentações do estoque", filtros, colunas, quem, ["Entrada e saída somam unidades de medidas diferentes (UN, M, MM) só como conferência de volume."]), linhas, {
    agruparPor: "dia",
    rotuloGrupo: br,
  });
}

/* ------------------------------------------------ Inventário ------------------------------------------------ */

async function inventario(p: Parametros, quem: Quem): Promise<Relatorio> {
  const supabase = await clienteServidor();
  if (!p.inventario) throw new Error("Escolha o inventário.");
  const [{ data: inv }, { data: dif, error }] = await Promise.all([
    supabase.from("inventarios").select("id, titulo, status, criado_em, finalizado_em").eq("id", p.inventario).maybeSingle(),
    supabase.rpc("diferencas_inventario", { inv: p.inventario }),
  ]);
  if (!inv) throw new Error("Inventário não encontrado.");
  if (error) throw new Error(error.message);
  const linhas: Linha[] = (dif ?? []).map((d) => ({
    codigo: d.codigo,
    descricao: d.descricao,
    marca: d.marca,
    unidade: d.unidade,
    sistema: Number(d.sistema),
    contado: Number(d.contado),
    diferenca: Number(d.diferenca),
  }));
  const colunas: Coluna[] = [
    { chave: "codigo", rotulo: "Código", tipo: "texto", peso: 9 },
    { chave: "descricao", rotulo: "Descrição", tipo: "texto", peso: 40 },
    { chave: "marca", rotulo: "Marca", tipo: "texto", peso: 9 },
    { chave: "unidade", rotulo: "Un.", tipo: "texto", peso: 4 },
    { chave: "sistema", rotulo: "No sistema", tipo: "qtd", peso: 8 },
    { chave: "contado", rotulo: "Contado", tipo: "qtd", peso: 8 },
    { chave: "diferenca", rotulo: "Diferença", tipo: "qtd", peso: 8 },
  ];
  const filtros = [`${inv.titulo}`, inv.status === "FINALIZADO" ? `Finalizado em ${new Date(inv.finalizado_em!).toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba" })}` : "Em andamento"];
  return montarRelatorio(base(`Inventário — ${inv.titulo}`, filtros, colunas, quem, ["Só aparecem os itens contados."]), linhas, { semTotal: true });
}

/* ------------------------------------------------ Vendas (pedidos) ------------------------------------------------ */

async function vendas(p: Parametros, quem: Quem): Promise<Relatorio> {
  const supabase = await clienteServidor();
  const { de, ate } = periodo(p);
  const [peds, { data: nomes }, { data: orcs }] = await Promise.all([
    todas((a, b) =>
      supabase
        .from("pedidos")
        .select("numero, criado_em, cliente_nome, vendedor_id, etapa, total, orcamento_id")
        .neq("etapa", "CANCELADO")
        .gte("criado_em", inicioDia(de))
        .lt("criado_em", inicioDia(diaSeguinte(ate)))
        .order("criado_em")
        .range(a, b),
    ),
    supabase.rpc("nomes_usuarios"),
    veCusto(quem.papel) ? supabase.from("orcamentos").select("id, numero") : Promise.resolve({ data: null }),
  ]);
  const nome = new Map((nomes ?? []).map((x) => [x.id, x.nome]));
  const numOrc = new Map((orcs ?? []).map((o) => [o.id, o.numero]));
  const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cuiaba" });
  const linhas: Linha[] = peds
    .map((x) => ({
      vendedor: nome.get(x.vendedor_id) ?? "—",
      dia: dia.format(new Date(x.criado_em)),
      pedido: x.numero,
      orcamento: numOrc.has(x.orcamento_id) ? formatarNumeroProposta(numOrc.get(x.orcamento_id)!) : "",
      cliente: x.cliente_nome,
      etapa: NOME_ETAPA[x.etapa as Etapa],
      total: Number(x.total),
    }))
    .sort((a, b) => a.vendedor.localeCompare(b.vendedor) || a.dia.localeCompare(b.dia));
  const colunas: Coluna[] = [
    { chave: "dia", rotulo: "Data", tipo: "data", peso: 8 },
    { chave: "pedido", rotulo: "Pedido", tipo: "inteiro", peso: 6 },
    { chave: "orcamento", rotulo: "Orçamento", tipo: "texto", peso: 8 },
    { chave: "cliente", rotulo: "Cliente", tipo: "texto", peso: 36 },
    { chave: "etapa", rotulo: "Etapa", tipo: "texto", peso: 10 },
    { chave: "total", rotulo: "Total", tipo: "moeda", peso: 12, somar: true },
  ];
  return montarRelatorio(base("Vendas por vendedor", [`Pedidos abertos de ${br(de)} a ${br(ate)}`, "Sem cancelados"], colunas, quem), linhas, { agruparPor: "vendedor" });
}

/* ------------------------------------------------ Contas a receber ------------------------------------------------ */

async function receber(_p: Parametros, quem: Quem): Promise<Relatorio> {
  const supabase = await clienteServidor();
  const pags = await todas((a, b) =>
    supabase
      .from("pedido_pagamentos")
      .select("tipo, numero, valor, vencimento, pedidos!inner(numero, cliente_nome, etapa)")
      .is("recebido_em", null)
      .neq("pedidos.etapa", "CANCELADO")
      .order("vencimento", { nullsFirst: true })
      .range(a, b),
  );
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cuiaba" }).format(new Date());
  const MES = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
  const linhas: Linha[] = pags.map((x) => ({
    grupo: !x.vencimento ? "Sem vencimento" : x.vencimento < hoje ? "Vencidas" : x.vencimento.slice(0, 7),
    vencimento: x.vencimento,
    pedido: x.pedidos.numero,
    cliente: x.pedidos.cliente_nome,
    parcela: x.tipo === "PARCELA" ? `Parcela ${x.numero}` : x.tipo === "ENTRADA" ? "Entrada" : "À vista",
    valor: Number(x.valor),
  }));
  const colunas: Coluna[] = [
    { chave: "vencimento", rotulo: "Vencimento", tipo: "data", peso: 9 },
    { chave: "pedido", rotulo: "Pedido", tipo: "inteiro", peso: 7 },
    { chave: "cliente", rotulo: "Cliente", tipo: "texto", peso: 40 },
    { chave: "parcela", rotulo: "Parcela", tipo: "texto", peso: 10 },
    { chave: "valor", rotulo: "Valor", tipo: "moeda", peso: 12, somar: true },
  ];
  return montarRelatorio(base("Contas a receber", [`Posição em ${br(hoje)}`, "Pagamentos ainda não recebidos"], colunas, quem), linhas, {
    agruparPor: "grupo",
    rotuloGrupo: (k) => (/^\d{4}-\d{2}$/.test(k) ? MES.format(new Date(`${k}-01T12:00:00Z`)).replace(/^./, (c) => c.toUpperCase()) : k),
  });
}

/* ------------------------------------------------ Resumo (painel em uma folha) ------------------------------------------------ */

type Painel = {
  ve_custo: boolean;
  estoque: Record<string, number | null>;
  categorias: Array<{ categoria: string; produtos: number; unidades: number; repor: number; valor: number | null }>;
  pedidos_etapa: Record<string, number>;
  pedidos_atrasados: number;
  orcamentos?: Record<string, number>;
  vendido_mes?: number;
  pedidos_mes?: number;
  receber?: Record<string, number>;
};

async function resumo(_p: Parametros, quem: Quem): Promise<Relatorio> {
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("painel", {});
  if (error) throw new Error(error.message);
  const pn = data as unknown as Painel;
  const L: Linha[] = [];
  const add = (grupo: string, indicador: string, valor: number | null, tipo: "moeda" | "qtd") =>
    L.push({ grupo, indicador, moeda: tipo === "moeda" ? valor : null, numero: tipo === "qtd" ? valor : null });
  const e = pn.estoque;
  if (pn.ve_custo) add("Estoque", "Valor em estoque (custo com IPI)", Number(e.valor), "moeda");
  add("Estoque", "Unidades em estoque", Number(e.unidades), "qtd");
  add("Estoque", "Produtos com estoque", Number(e.com_estoque), "qtd");
  add("Estoque", "Para repor (no mínimo ou abaixo)", Number(e.repor), "qtd");
  add("Estoque", "Zerados", Number(e.zerados), "qtd");
  add("Estoque", "Com saldo negativo", Number(e.negativos), "qtd");
  if (pn.vendido_mes !== undefined) {
    add("Vendas do mês", "Vendido (pedidos sem cancelados)", Number(pn.vendido_mes), "moeda");
    add("Vendas do mês", "Pedidos", Number(pn.pedidos_mes), "qtd");
  }
  if (pn.orcamentos) {
    const o = pn.orcamentos;
    add("Orçamentos", "Em aberto (rascunho + enviado)", Number(o.abertos), "qtd");
    add("Orçamentos", "Valor em aberto", Number(o.abertos_valor), "moeda");
    add("Orçamentos", "Emitidos no mês", Number(o.emitidos_mes), "qtd");
    const dec = Number(o.aprovados_90) + Number(o.perdidos_90);
    L.push({ grupo: "Orçamentos", indicador: "Taxa de aprovação (90 dias)", numero: null, moeda: null, texto: dec ? `${Math.round((Number(o.aprovados_90) / dec) * 100)}%` : "—" });
  }
  for (const [et, n] of Object.entries(pn.pedidos_etapa)) add("Pedidos em andamento", NOME_ETAPA[et as Etapa] ?? et, n, "qtd");
  add("Pedidos em andamento", "Com entrega atrasada", pn.pedidos_atrasados, "qtd");
  if (pn.receber) {
    add("A receber", "Em aberto", Number(pn.receber.aberto), "moeda");
    add("A receber", "Vencido", Number(pn.receber.vencido), "moeda");
    add("A receber", "Próximos 30 dias", Number(pn.receber.proximos_30), "moeda");
  }
  for (const c of pn.categorias) {
    L.push({ grupo: "Estoque por categoria", indicador: c.categoria, numero: Number(c.unidades), moeda: c.valor === null ? null : Number(c.valor), texto: c.repor ? `${c.repor} para repor` : "" });
  }
  const colunas: Coluna[] = [
    { chave: "indicador", rotulo: "Indicador", tipo: "texto", peso: 40 },
    { chave: "numero", rotulo: "Quantidade", tipo: "qtd", peso: 12 },
    { chave: "moeda", rotulo: "Valor", tipo: "moeda", peso: 14 },
    { chave: "texto", rotulo: "Obs.", tipo: "texto", peso: 14 },
  ];
  return montarRelatorio(base("Resumo geral", ["Mês atual"], colunas, quem), L, { agruparPor: "grupo", semTotal: true });
}

export async function gerarDadosRelatorio(tipo: TipoRelatorio, p: Parametros, quem: Quem): Promise<Relatorio> {
  const f = { estoque, estoque_dn: estoqueDn, compra, encomendar, movimentacoes, inventario, vendas, receber, resumo }[tipo];
  return f(p, quem);
}

export const RELATORIOS: Array<{ tipo: TipoRelatorio; titulo: string; descricao: string }> = [
  { tipo: "resumo", titulo: "Resumo geral", descricao: "O painel em uma folha: estoque, vendas, orçamentos, pedidos e a receber." },
  { tipo: "estoque_dn", titulo: "Estoque por categoria e DN", descricao: "Resumo: em cada categoria, uma linha por DN com quantidade e valor, subtotal por categoria e total geral." },
  { tipo: "estoque", titulo: "Estoque por categoria (detalhado)", descricao: "Produto a produto, em ordem de DN: saldo por marca, mínimo, situação e valor, com subtotal por categoria." },
  { tipo: "compra", titulo: "Compra sugerida", descricao: "Produtos no mínimo ou abaixo (descontando reservas) e quanto comprar." },
  { tipo: "encomendar", titulo: "Itens a encomendar e fabricar", descricao: "O que os pedidos em andamento precisam que não sai do estoque." },
  { tipo: "movimentacoes", titulo: "Movimentações do estoque", descricao: "Entradas, saídas e ajustes do período, dia a dia, com motivo e quem lançou." },
  { tipo: "inventario", titulo: "Inventário", descricao: "Contado × sistema e diferenças de um inventário." },
  { tipo: "vendas", titulo: "Vendas por vendedor", descricao: "Pedidos do período por vendedor, com subtotal." },
  { tipo: "receber", titulo: "Contas a receber", descricao: "Entradas e parcelas em aberto, vencidas e por mês." },
];
