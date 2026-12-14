import "server-only";
import { hojeCuiaba, somarDias } from "./datas";
import { NOME_STATUS, type StatusOrcamento } from "./orcamentos";
import { ETAPAS, NOME_ETAPA, type Etapa, type SituacaoItem } from "./pedidos";
import { clienteServidor } from "./supabase/servidor";

/**
 * Painéis de TV por setor (Victor, 07/12/2026): Diretoria (visão geral), Fábrica (tubos a fabricar) e Estoque
 * (pedidos por prazo de entrega). Tudo lido com o login de quem está na TV: o RLS decide o que aparece; consulta sem
 * permissão vira null e o bloco some (nunca zero falso). Prioridade = prazo de entrega (mais cedo primeiro).
 */

type Cliente = Awaited<ReturnType<typeof clienteServidor>>;
const LIMITE = 1000;

async function todas<T>(pagina: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[] | null> {
  const linhas: T[] = [];
  for (let de = 0; ; de += LIMITE) {
    const { data, error } = await pagina(de, de + LIMITE - 1);
    if (error || !data) return null;
    linhas.push(...data);
    if (data.length < LIMITE) return linhas;
  }
}

/** Pedido em andamento: ainda não saiu (Enviado/Entregue) nem foi cancelado. */
export const ETAPAS_ABERTAS: Etapa[] = ["VENDIDO", "CONFERENCIA", "FABRICACAO", "PALETIZADO", "CONFIRMADO", "PAGO"];

export type Urgencia = "atrasado" | "hoje" | "semana" | "normal" | "sem-prazo";

/** Atrasado (prazo passou), vence hoje, vence em até 3 dias, normal ou sem prazo. */
export function urgencia(prazo: string | null, hoje = hojeCuiaba()): Urgencia {
  if (!prazo) return "sem-prazo";
  if (prazo < hoje) return "atrasado";
  if (prazo === hoje) return "hoje";
  if (prazo <= somarDias(hoje, 3)) return "semana";
  return "normal";
}

/** Dias até o prazo (negativo = atrasado). */
export function diasAte(prazo: string, hoje = hojeCuiaba()): number {
  return Math.round((Date.parse(`${prazo}T00:00:00Z`) - Date.parse(`${hoje}T00:00:00Z`)) / 86_400_000);
}

/** Prazo mais cedo primeiro; sem prazo no fim; empate → o pedido mais antigo primeiro (ordem de chegada). */
export function porPrazo<T extends { prazo_entrega: string | null; criado_em: string }>(a: T, b: T): number {
  if (a.prazo_entrega !== b.prazo_entrega) {
    if (!a.prazo_entrega) return 1;
    if (!b.prazo_entrega) return -1;
    return a.prazo_entrega < b.prazo_entrega ? -1 : 1;
  }
  return a.criado_em < b.criado_em ? -1 : a.criado_em > b.criado_em ? 1 : 0;
}

export interface ItemPainel {
  descricao: string;
  quantidade: number;
  unidade: string;
  situacao: SituacaoItem;
  fab_status?: string | null;
  ordem?: number;
}

export interface PedidoPainel {
  id: number;
  numero: number;
  cliente: string;
  etapa: Etapa;
  prazo_entrega: string | null;
  criado_em: string;
  atualizado_em: string;
  destino: string | null;
  transportadora: string | null;
  nota_fiscal: string | null;
  itens: ItemPainel[];
}

interface LinhaPedido {
  id: number;
  numero: number;
  cliente_nome: string | null;
  etapa: Etapa;
  prazo_entrega: string | null;
  criado_em: string;
  atualizado_em: string;
  destino: string | null;
  transportadora: string | null;
  nota_fiscal: string | null;
}

async function pedidosComItens(sb: Cliente, pedidos: LinhaPedido[], situacoes?: SituacaoItem[]): Promise<PedidoPainel[]> {
  const ids = pedidos.map((p) => p.id);
  const itens: Array<{ pedido_id: number; ordem: number; descricao: string; quantidade: number; unidade: string; situacao: SituacaoItem; fab_status: string | null }> = [];
  for (let i = 0; i < ids.length; i += 200) {
    const lote = ids.slice(i, i + 200);
    const l = await todas<(typeof itens)[number]>((de, ate) => {
      let q = sb.from("pedido_itens").select("pedido_id, ordem, descricao, quantidade, unidade, situacao, fab_status").in("pedido_id", lote);
      if (situacoes) q = q.in("situacao", situacoes);
      return q.order("pedido_id").order("ordem").range(de, ate);
    });
    if (l) itens.push(...l);
  }
  const porPedido = new Map<number, ItemPainel[]>();
  for (const it of itens) {
    const lista = porPedido.get(it.pedido_id) ?? [];
    lista.push({ descricao: it.descricao, quantidade: Number(it.quantidade), unidade: it.unidade, situacao: it.situacao, fab_status: it.fab_status, ordem: it.ordem });
    porPedido.set(it.pedido_id, lista);
  }
  return pedidos.map((p) => ({
    id: p.id,
    numero: p.numero,
    cliente: p.cliente_nome ?? "—",
    etapa: p.etapa,
    prazo_entrega: p.prazo_entrega,
    criado_em: p.criado_em,
    atualizado_em: p.atualizado_em,
    destino: p.destino,
    transportadora: p.transportadora,
    nota_fiscal: p.nota_fiscal,
    itens: porPedido.get(p.id) ?? [],
  }));
}

const CAMPOS_PEDIDO = "id, numero, cliente_nome, etapa, prazo_entrega, criado_em, atualizado_em, destino, transportadora, nota_fiscal";

async function pedidosAbertos(sb: Cliente): Promise<LinhaPedido[] | null> {
  return todas<LinhaPedido>((de, ate) => sb.from("pedidos").select(CAMPOS_PEDIDO).in("etapa", ETAPAS_ABERTAS).order("id").range(de, ate));
}

// ---------------------------------------------------------------- Fábrica

export interface DadosFabrica {
  pedidos: PedidoPainel[];
  /** Pedidos com os itens de cada fase da tela da Fábrica (Victor, 14/12/2026). */
  aFazer: PedidoPainel[];
  fazendo: PedidoPainel[];
  prontos: PedidoPainel[];
  totalPecas: number;
  atrasados: number;
}

/** Pedidos em andamento com itens a FABRICAR (tubos/tocos feitos na fábrica), por prazo de entrega. */
export async function carregarFabrica(): Promise<DadosFabrica | null> {
  const sb = await clienteServidor();
  const abertos = await pedidosAbertos(sb);
  if (!abertos) return null;
  const comItens = await pedidosComItens(sb, abertos, ["FABRICAR"]);
  const pedidos = comItens.filter((p) => p.itens.length > 0).sort(porPrazo);
  const hoje = hojeCuiaba();
  const fase = (f: (st: string | null | undefined) => boolean) =>
    pedidos.map((p) => ({ ...p, itens: p.itens.filter((i) => f(i.fab_status)) })).filter((p) => p.itens.length > 0);
  return {
    pedidos,
    aFazer: fase((st) => !st),
    fazendo: fase((st) => st === "FAZENDO"),
    prontos: fase((st) => st === "PRONTO"),
    totalPecas: pedidos.reduce((s, p) => s + p.itens.reduce((t, i) => t + (i.unidade === "UN" ? i.quantidade : 0), 0), 0),
    atrasados: pedidos.filter((p) => urgencia(p.prazo_entrega, hoje) === "atrasado").length,
  };
}

// ---------------------------------------------------------------- Estoque

export interface CompraChegando {
  id: number;
  numero: string;
  fornecedor: string;
  previsao: string | null;
  itens: number;
}

export interface DadosEstoque {
  abertos: PedidoPainel[];
  enviados: PedidoPainel[];
  compras: CompraChegando[] | null;
}

/** Pedidos em andamento (por prazo), enviados nos últimos 15 dias e compras a caminho. */
export async function carregarEstoque(): Promise<DadosEstoque | null> {
  const sb = await clienteServidor();
  const hoje = hojeCuiaba();
  const [abertos, enviados, compras] = await Promise.all([
    pedidosAbertos(sb),
    todas<LinhaPedido>((de, ate) =>
      sb
        .from("pedidos")
        .select(CAMPOS_PEDIDO)
        .in("etapa", ["ENVIADO", "ENTREGUE"])
        .gte("atualizado_em", `${somarDias(hoje, -15)}T04:00:00Z`)
        .order("atualizado_em", { ascending: false })
        .range(de, ate),
    ),
    todas<{ id: number; fornecedor: string; previsao: string | null; numero_pedido: number | null; ano_pedido: number | null; pedido_fornecedor: string | null; compra_itens: Array<{ id: number }> }>(
      (de, ate) =>
        sb
          .from("compras")
          .select("id, fornecedor, previsao, numero_pedido, ano_pedido, pedido_fornecedor, compra_itens(id)")
          .in("status", ["PEDIDO", "PARCIAL"])
          .order("previsao", { ascending: true, nullsFirst: false })
          .range(de, ate),
    ),
  ]);
  if (!abertos) return null;
  return {
    abertos: (await pedidosComItens(sb, abertos)).sort(porPrazo),
    enviados: enviados ? await pedidosComItens(sb, enviados) : [],
    compras: compras
      ? compras.map((c) => ({
          id: c.id,
          numero: c.numero_pedido ? `${String(c.numero_pedido).padStart(3, "0")}/${c.ano_pedido ?? ""}` : (c.pedido_fornecedor ?? `#${c.id}`),
          fornecedor: c.fornecedor,
          previsao: c.previsao,
          itens: c.compra_itens?.length ?? 0,
        }))
      : null,
  };
}

// ---------------------------------------------------------------- Logística

export interface DadosLogistica {
  paraEnviar: PedidoPainel[];
  emPreparo: PedidoPainel[];
  enviados: PedidoPainel[];
}

/** Logística (Victor, 14/12/2026): para emitir nota e enviar (paletização), o que vem chegando e os enviados (7 dias). */
export async function carregarLogistica(): Promise<DadosLogistica | null> {
  const sb = await clienteServidor();
  const hoje = hojeCuiaba();
  const [abertos, enviados] = await Promise.all([
    pedidosAbertos(sb),
    todas<LinhaPedido>((de, ate) =>
      sb
        .from("pedidos")
        .select(CAMPOS_PEDIDO)
        .in("etapa", ["ENVIADO", "ENTREGUE"])
        .gte("atualizado_em", `${somarDias(hoje, -7)}T04:00:00Z`)
        .order("atualizado_em", { ascending: false })
        .range(de, ate),
    ),
  ]);
  if (!abertos) return null;
  const todos = (await pedidosComItens(sb, abertos)).sort(porPrazo);
  return {
    paraEnviar: todos.filter((p) => p.etapa === "PALETIZADO"),
    emPreparo: todos.filter((p) => p.etapa !== "PALETIZADO"),
    enviados: enviados ? await pedidosComItens(sb, enviados) : [],
  };
}

// ---------------------------------------------------------------- Diretoria

export interface Fatia {
  rotulo: string;
  valor: number;
  texto: string;
}

export interface DadosDiretoria {
  mesNome: string;
  vendasMes: number | null;
  vendasMesAnterior: number | null;
  pedidosMes: number | null;
  vendasPorDia: Array<{ dia: string; valor: number }> | null;
  orcamentosPorStatus: Fatia[] | null;
  orcamentosAbertos: { quantidade: number; valor: number } | null;
  pedidosPorEtapa: Fatia[] | null;
  pedidosAtrasados: PedidoPainel[] | null;
  estoqueValor: number | null;
  abaixoMinimo: number | null;
  comprasACaminho: number | null;
  porVendedor: Fatia[] | null;
}

const MES_LONGO = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

export async function carregarDiretoria(): Promise<DadosDiretoria> {
  const sb = await clienteServidor();
  const hoje = hojeCuiaba();
  const inicioMes = `${hoje.slice(0, 7)}-01`;
  const inicioAnterior = `${somarDias(inicioMes, -1).slice(0, 7)}-01`;
  // Mesmo dia do mês anterior (comparação justa com o mês ainda em andamento).
  const mesmoDiaAnterior = somarDias(inicioAnterior, Number(hoje.slice(8, 10)) - 1);
  const utc = (d: string) => `${d}T04:00:00Z`;

  const [pedidosRecentes, orcamentos, abertos, estoque, repor, compras, perfis] = await Promise.all([
    todas<{ total: number | null; criado_em: string; etapa: Etapa; vendedor_id: string | null }>((de, ate) =>
      sb.from("pedidos").select("total, criado_em, etapa, vendedor_id").gte("criado_em", utc(inicioAnterior)).neq("etapa", "CANCELADO").order("id").range(de, ate),
    ),
    todas<{ id: number; status: StatusOrcamento }>((de, ate) => sb.from("orcamentos").select("id, status").eq("atual", true).order("id").range(de, ate)),
    pedidosAbertos(sb),
    todas<{ valor_total: number | null }>((de, ate) => sb.from("estoque_valorizado").select("valor_total").gt("saldo", 0).order("id").range(de, ate)),
    sb.from("estoque_produtos").select("id", { count: "exact", head: true }).eq("status", "REPOR").eq("em_revisao", false),
    sb.from("compras").select("id", { count: "exact", head: true }).in("status", ["PEDIDO", "PARCIAL"]),
    todas<{ id: string; nome: string }>((de, ate) => sb.from("perfis").select("id, nome").order("nome").range(de, ate)),
  ]);

  // Vendas = pedidos (nascem do orçamento aprovado) criados no mês, sem cancelados.
  let vendasMes: number | null = null;
  let vendasMesAnterior: number | null = null;
  let pedidosMes: number | null = null;
  let vendasPorDia: DadosDiretoria["vendasPorDia"] = null;
  let porVendedor: Fatia[] | null = null;
  if (pedidosRecentes) {
    const doMes = pedidosRecentes.filter((p) => hojeCuiaba(new Date(p.criado_em)) >= inicioMes);
    vendasMes = doMes.reduce((s, p) => s + Number(p.total ?? 0), 0);
    pedidosMes = doMes.length;
    vendasMesAnterior = pedidosRecentes
      .filter((p) => {
        const d = hojeCuiaba(new Date(p.criado_em));
        return d >= inicioAnterior && d <= mesmoDiaAnterior;
      })
      .reduce((s, p) => s + Number(p.total ?? 0), 0);
    const dias = new Map<string, number>();
    for (let d = inicioMes; d <= hoje; d = somarDias(d, 1)) dias.set(d, 0);
    for (const p of doMes) {
      const d = hojeCuiaba(new Date(p.criado_em));
      dias.set(d, (dias.get(d) ?? 0) + Number(p.total ?? 0));
    }
    vendasPorDia = [...dias].map(([dia, valor]) => ({ dia, valor }));
    const nomes = new Map((perfis ?? []).map((p) => [p.id, p.nome]));
    const soma = new Map<string, number>();
    for (const p of doMes) {
      const nome = (p.vendedor_id && nomes.get(p.vendedor_id)) || "Sem vendedor";
      soma.set(nome, (soma.get(nome) ?? 0) + Number(p.total ?? 0));
    }
    porVendedor = [...soma].sort((a, b) => b[1] - a[1]).map(([rotulo, valor]) => ({ rotulo, valor, texto: "" }));
  }

  let orcamentosPorStatus: Fatia[] | null = null;
  let orcamentosAbertos: DadosDiretoria["orcamentosAbertos"] = null;
  if (orcamentos) {
    const cont = new Map<StatusOrcamento, number>();
    for (const o of orcamentos) cont.set(o.status, (cont.get(o.status) ?? 0) + 1);
    orcamentosPorStatus = (["RASCUNHO", "ENVIADO", "APROVADO", "PERDIDO", "CANCELADO"] as StatusOrcamento[])
      .filter((s) => cont.get(s))
      .map((s) => ({ rotulo: NOME_STATUS[s], valor: cont.get(s) ?? 0, texto: String(cont.get(s) ?? 0) }));
    const idsAbertos = orcamentos.filter((o) => o.status === "RASCUNHO" || o.status === "ENVIADO").map((o) => o.id);
    let valor = 0;
    let ok = true;
    for (let i = 0; i < idsAbertos.length && ok; i += 200) {
      const lote = idsAbertos.slice(i, i + 200);
      const l = await todas<{ preco_com_ipi: number | null; quantidade: number | null }>((de, ate) =>
        sb.from("orcamento_itens").select("preco_com_ipi, quantidade").in("orcamento_id", lote).order("id").range(de, ate),
      );
      if (!l) ok = false;
      else valor += l.reduce((s, it) => s + Number(it.preco_com_ipi ?? 0) * Number(it.quantidade ?? 0), 0);
    }
    if (ok) orcamentosAbertos = { quantidade: idsAbertos.length, valor };
  }

  let pedidosPorEtapa: Fatia[] | null = null;
  let pedidosAtrasados: PedidoPainel[] | null = null;
  if (abertos) {
    pedidosPorEtapa = ETAPAS.filter((e) => ETAPAS_ABERTAS.includes(e)).map((e) => {
      const n = abertos.filter((p) => p.etapa === e).length;
      return { rotulo: NOME_ETAPA[e], valor: n, texto: String(n) };
    });
    const atrasados = abertos.filter((p) => p.prazo_entrega && p.prazo_entrega < hoje);
    pedidosAtrasados = (await pedidosComItens(sb, atrasados)).sort(porPrazo);
  }

  return {
    mesNome: MES_LONGO.format(new Date(`${inicioMes}T12:00:00Z`)),
    vendasMes,
    vendasMesAnterior,
    pedidosMes,
    vendasPorDia,
    orcamentosPorStatus,
    orcamentosAbertos,
    pedidosPorEtapa,
    pedidosAtrasados,
    estoqueValor: estoque ? estoque.reduce((s, e) => s + Number(e.valor_total ?? 0), 0) : null,
    abaixoMinimo: repor.error ? null : (repor.count ?? null),
    comprasACaminho: compras.error ? null : (compras.count ?? null),
    porVendedor,
  };
}

// ---------------------------------------------------------------- Pintura

/*
 * Pintura (Victor, 14/12/2026): toda válvula, tubo e conexão passa pela pintura. Tubos vão para a pintura da
 * fábrica (azul = água, vermelho = esgoto); conexões e válvulas, para a pintura preta perto do estoque.
 * Painel só mostra (ninguém marca); o pedido sai quando vai para Paletização.
 */
export type CorPintura = "agua" | "esgoto" | "preta";

const SEM_PINTURA = /^(ANEL|ARRUELA|PARAFUSO|PORCA|TAMP|VOLANTE|HIDR|MEDIDOR|JGIBAULT|JUNTA GIBAULT|KIT|LUVA.*FLEX|UNI[AÃ]O)/i;
const TUBO = /^(TUBO|TOCO|TFL|TFP|TFF|TFLAV|TK[79]|TUBINT|TCL)/i;

export function corPintura(descricao: string): CorPintura | null {
  const d = descricao.trim();
  if (SEM_PINTURA.test(d)) return null;
  if (TUBO.test(d)) return /ESG|TUBINT|K7/i.test(d) ? "esgoto" : "agua";
  return "preta";
}

export interface DadosPintura {
  agua: PedidoPainel[];
  esgoto: PedidoPainel[];
  preta: PedidoPainel[];
}

export async function carregarPintura(): Promise<DadosPintura | null> {
  const sb = await clienteServidor();
  const abertos = await pedidosAbertos(sb);
  if (!abertos) return null;
  const antes = abertos.filter((p) => p.etapa !== "PALETIZADO");
  const todos = (await pedidosComItens(sb, antes, ["ESTOQUE", "FABRICAR", "ENCOMENDAR", "PENDENTE"])).sort(porPrazo);
  // Flange do tubo fabricado é soldada no tubo e pintada junto, na fábrica (Victor, 14/12/2026): cor do tubo dela.
  const cor = (p: PedidoPainel, i: ItemPainel): CorPintura | null => {
    const m = i.descricao.match(/p\/ tubo do item (\d+)/i);
    if (!m) return corPintura(i.descricao);
    const tubo = p.itens.find((x) => x.ordem === Number(m[1]));
    return tubo ? corPintura(tubo.descricao) : "agua";
  };
  const de = (c: CorPintura) =>
    todos.map((p) => ({ ...p, itens: p.itens.filter((i) => cor(p, i) === c) })).filter((p) => p.itens.length > 0);
  return { agua: de("agua"), esgoto: de("esgoto"), preta: de("preta") };
}
