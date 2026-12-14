import "server-only";
import { hojeCuiaba, somarDias } from "./datas";
import { inteiro, moeda } from "./formato";
import { carregarMeta, type MetaDoMes } from "./meta";
import { NOME_STATUS } from "./orcamentos";
import { NOME_ETAPA, type Etapa } from "./pedidos";
import type { Papel } from "./papeis";
import { clienteServidor } from "./supabase/servidor";

/**
 * Início por setor (prévia aprovada pelo Victor em 30/11/2026).
 * Tudo é lido com o login da pessoa: o RLS decide o que ela vê. Cartão cuja consulta falha (sem permissão)
 * some, em vez de mostrar um zero enganoso. Nada aqui é inventado: sem dados, o cartão diz que está vazio.
 */

export type Tom = "perigo" | "alerta" | "marca" | "ok";
export type Visao = "gerente" | "vendas" | "estoque" | "financeiro" | "logistica" | "leitura";

export interface Numero {
  rotulo: string;
  valor: string;
  detalhe?: string;
  chip?: { tom: Tom; texto: string };
  href?: string;
}

export interface PendenciaInicio {
  titulo: string;
  detalhe: string;
  rotulo: string;
  href: string;
  tom: Tom;
}

export interface Atalho {
  titulo: string;
  detalhe: string;
  href: string;
}

export interface Grafico {
  titulo: string;
  legenda: string;
  resumo: string;
  dias: Array<{ dia: string; valor: number }>;
}

/** Gráfico de barras embaixo de "O que precisa de você hoje" (muda por setor). */
export interface BarrasInicio {
  titulo: string;
  extra?: string;
  dados: Array<{ rotulo: string; valor: number; texto: string }>;
  rodape?: string;
  vazio: string;
  href?: string;
}

export interface DadosInicio {
  visao: Visao;
  mes: MesInicio;
  numeros: Numero[];
  pendencias: PendenciaInicio[];
  grafico: Grafico | null;
  barras?: BarrasInicio | null;
  atalhos: Atalho[];
  aviso?: string;
  /** Meta do mês (só Admin/Gerente, 09/12/2026). */
  meta?: MetaDoMes | null;
}

type Cliente = Awaited<ReturnType<typeof clienteServidor>>;

export function visaoDoPapel(papel: Papel): Visao {
  if (papel === "fabrica") return "logistica"; // Fábrica vê a fila de pedidos (as pendências vêm do próprio papel)
  return papel === "admin" || papel === "gerente" ? "gerente" : papel;
}

const ORDEM_TOM: Record<Tom, number> = { perigo: 0, alerta: 1, marca: 2, ok: 3 };
const LIMITE = 1000;

const MES_LONGO = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" });
const nomeMes = (iso: string) => MES_LONGO.format(new Date(`${iso.slice(0, 7)}-15T12:00:00Z`));

/** R$ 9,82 mi / R$ 184 mil / R$ 950,00 */
export function moedaCurta(v: number): string {
  if (Math.abs(v) >= 1_000_000) return `R$ ${(v / 1_000_000).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} mi`;
  if (Math.abs(v) >= 10_000) return `R$ ${Math.round(v / 1000).toLocaleString("pt-BR")} mil`;
  return moeda(v);
}

const plural = (n: number, um: string, varios: string) => `${inteiro(n)} ${n === 1 ? um : varios}`;

/** Lê todas as linhas (o PostgREST devolve no máximo 1000 por vez). Erro → null (sem permissão ou falha). */
async function todas<T>(pagina: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[] | null> {
  const linhas: T[] = [];
  for (let de = 0; ; de += LIMITE) {
    const { data, error } = await pagina(de, de + LIMITE - 1);
    if (error || !data) return null;
    linhas.push(...data);
    if (data.length < LIMITE) return linhas;
  }
}

/** Contagem exata sem trazer as linhas. Erro → null. */
async function contar(q: PromiseLike<{ count: number | null; error: unknown }>): Promise<number | null> {
  const { count, error } = await q;
  return error || count === null ? null : count;
}

interface Periodo {
  /** Hoje de verdade (Cuiabá): prazos, vencidas e "há 5 dias" usam sempre este. */
  hoje: string;
  /** Mês escolhido na setinha do topo (padrão: o atual). */
  inicioMes: string;
  /** Último dia mostrado do mês escolhido: o fim do mês ou hoje, se for o mês atual. */
  fim: string;
  proximoMes: string;
  inicioMesAnterior: string;
  seteDias: string;
}

function periodo(mes?: string): Periodo {
  const hoje = hojeCuiaba();
  const atual = `${hoje.slice(0, 7)}-01`;
  const pedido = mes && /^\d{4}-\d{2}$/.test(mes) ? `${mes}-01` : atual;
  const inicioMes = pedido > atual ? atual : pedido;
  const proximoMes = `${somarDias(inicioMes, 32).slice(0, 7)}-01`;
  const fimMes = somarDias(proximoMes, -1);
  return {
    hoje,
    inicioMes,
    fim: fimMes < hoje ? fimMes : hoje,
    proximoMes,
    inicioMesAnterior: `${somarDias(inicioMes, -1).slice(0, 7)}-01`,
    seteDias: somarDias(hoje, -7),
  };
}

export interface MesInicio {
  /** "2026-11" */
  atual: string;
  nome: string;
  anterior: string;
  proximo: string | null;
}

function mesDoPeriodo(p: Periodo): MesInicio {
  const nome = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${p.inicioMes}T12:00:00Z`))
    .replace(/^./, (c) => c.toUpperCase());
  return {
    atual: p.inicioMes.slice(0, 7),
    nome,
    anterior: p.inicioMesAnterior.slice(0, 7),
    proximo: p.proximoMes <= p.hoje ? p.proximoMes.slice(0, 7) : null,
  };
}

/** Dias do mês escolhido (até hoje, se for o atual), com a contagem de cada um. */
function diasDoMes(p: Periodo, datas: string[]): Grafico["dias"] {
  const conta = new Map<string, number>();
  for (const d of datas) conta.set(d.slice(0, 10), (conta.get(d.slice(0, 10)) ?? 0) + 1);
  const dias: Grafico["dias"] = [];
  for (let d = p.inicioMes; d <= p.fim; d = somarDias(d, 1)) dias.push({ dia: d, valor: conta.get(d) ?? 0 });
  return dias;
}

// ------------------------------------------------------------------------------------------------
// Blocos de dados (cada um devolve null quando o papel não enxerga)
// ------------------------------------------------------------------------------------------------

/** Orçamentos (versão atual) emitidos do mês anterior até hoje. Vendas só recebe os próprios (RLS). */
async function orcamentosRecentes(sb: Cliente, p: Periodo) {
  return todas<{ emitido_em: string }>((de, ate) =>
    sb.from("orcamentos").select("emitido_em").eq("atual", true).gte("emitido_em", p.inicioMesAnterior).lte("emitido_em", p.fim).order("id").range(de, ate),
  );
}

async function orcamentosAbertos(sb: Cliente, p: Periodo) {
  const orc = await todas<{ id: number; status: string; emitido_em: string }>((de, ate) =>
    sb.from("orcamentos").select("id, status, emitido_em").eq("atual", true).in("status", ["RASCUNHO", "ENVIADO"]).order("id").range(de, ate),
  );
  if (!orc) return null;
  let valor = 0;
  const ids = orc.map((o) => o.id);
  // Em lotes, para a URL não ficar enorme.
  for (let i = 0; i < ids.length; i += 200) {
    const lote = ids.slice(i, i + 200);
    const itens = await todas<{ preco_com_ipi: number | null; quantidade: number | null }>((de, ate) =>
      sb.from("orcamento_itens").select("preco_com_ipi, quantidade").in("orcamento_id", lote).order("id").range(de, ate),
    );
    if (!itens) return null;
    for (const it of itens) valor += Number(it.preco_com_ipi ?? 0) * Number(it.quantidade ?? 0);
  }
  const enviados = orc.filter((o) => o.status === "ENVIADO");
  const limite = somarDias(p.hoje, -5);
  return {
    quantidade: orc.length,
    valor,
    enviados: enviados.length,
    semResposta: enviados.filter((o) => o.emitido_em <= limite).length,
  };
}

function cartoesDoMes(recentes: { emitido_em: string }[], p: Periodo, rotulo: string): Numero {
  const doMes = recentes.filter((o) => o.emitido_em >= p.inicioMes).length;
  const anterior = recentes.filter((o) => o.emitido_em < p.inicioMes).length;
  const dif = doMes - anterior;
  return {
    rotulo,
    valor: inteiro(doMes),
    detalhe: `${nomeMes(p.inicioMesAnterior)}: ${inteiro(anterior)}`,
    chip:
      anterior === 0
        ? undefined
        : { tom: dif >= 0 ? "ok" : "alerta", texto: `${dif >= 0 ? "+" : "−"}${inteiro(Math.abs(dif))} vs mês anterior` },
    href: "/orcamentos?todos=1",
  };
}

async function itensACaminho(sb: Cliente) {
  const linhas = await todas<{ compras: number[] | null }>((de, ate) => sb.from("compras_a_caminho").select("compras").order("produto_id").range(de, ate));
  if (!linhas) return null;
  const compras = new Set(linhas.flatMap((l) => l.compras ?? []));
  return { itens: linhas.length, compras: compras.size };
}

function cartaoACaminho(c: { itens: number; compras: number }): Numero {
  return {
    rotulo: "Itens de compra a caminho",
    valor: inteiro(c.itens),
    detalhe: c.compras ? `em ${plural(c.compras, "pedido de compra", "pedidos de compra")}` : "nenhuma compra aberta",
    chip: c.itens ? { tom: "marca", texto: "a receber" } : undefined,
    href: "/estoque/compras",
  };
}

const contarRepor = (sb: Cliente) =>
  contar(sb.from("estoque_produtos").select("id", { count: "exact", head: true }).eq("status", "REPOR").eq("em_revisao", false));
const contarNegativos = (sb: Cliente) =>
  contar(sb.from("estoque_produtos").select("id", { count: "exact", head: true }).or("tem_marca_negativa.eq.true,saldo.lt.0"));

// ------------------------------------------------------------------------------------------------
// Visões
// ------------------------------------------------------------------------------------------------

async function visaoGerente(sb: Cliente, p: Periodo, papel: Papel, usuarioId: string): Promise<Omit<DadosInicio, "visao" | "mes">> {
  const [abertos, recentes, valorizado, comSaldo, caminho, repor, negativos, semCusto, licitacoes, enviadosEquipe] = await Promise.all([
    orcamentosAbertos(sb, p),
    orcamentosRecentes(sb, p),
    todas<{ valor_total: number | null }>((de, ate) => sb.from("estoque_valorizado").select("valor_total").gt("saldo", 0).order("id").range(de, ate)),
    contar(sb.from("estoque_produtos").select("id", { count: "exact", head: true }).gt("saldo", 0)),
    itensACaminho(sb),
    contarRepor(sb),
    contarNegativos(sb),
    contar(sb.from("produtos_sem_custo").select("id", { count: "exact", head: true })),
    todas<{ status: string }>((de, ate) => sb.from("licitacoes").select("status").in("status", ["NOVA", "INTERESSE"]).order("id").range(de, ate)),
    // Enviados há 5+ dias de outros vendedores (os próprios já vêm em minhas_pendencias, um por um).
    contar(
      sb
        .from("orcamentos")
        .select("id", { count: "exact", head: true })
        .eq("atual", true)
        .eq("status", "ENVIADO")
        .neq("vendedor_id", usuarioId)
        .lte("emitido_em", somarDias(p.hoje, -5)),
    ),
  ]);

  const numeros: Numero[] = [];
  if (abertos)
    numeros.push({
      rotulo: "Orçamentos em aberto",
      valor: moedaCurta(abertos.valor),
      detalhe: plural(abertos.quantidade, "orçamento", "orçamentos"),
      chip: abertos.enviados ? { tom: "marca", texto: plural(abertos.enviados, "enviado", "enviados") } : undefined,
      href: "/orcamentos?todos=1",
    });
  if (recentes) numeros.push(cartoesDoMes(recentes, p, "Orçamentos no mês"));
  const valor = valorizado?.reduce((a, l) => a + Number(l.valor_total ?? 0), 0) ?? 0;
  if (valorizado && valorizado.some((l) => l.valor_total !== null))
    numeros.push({
      rotulo: "Estoque valorizado",
      valor: moedaCurta(valor),
      detalhe: comSaldo === null ? "custo com IPI" : `${plural(comSaldo, "produto", "produtos")} com saldo`,
      href: "/estoque",
    });
  if (caminho) numeros.push(cartaoACaminho(caminho));

  const pendencias: PendenciaInicio[] = [];
  if (negativos)
    pendencias.push({
      tom: "perigo",
      titulo: `${plural(negativos, "produto", "produtos")} com saldo negativo`,
      detalhe: "Confira as saídas ou lance um ajuste com motivo",
      rotulo: "Ver lista",
      href: "/estoque?filtro=NEGATIVO",
    });
  if (repor)
    pendencias.push({
      tom: "alerta",
      titulo: `${plural(repor, "produto abaixo", "produtos abaixo")} do estoque mínimo`,
      detalhe: "Confira antes do próximo pedido de compra",
      rotulo: "Ver lista",
      href: "/estoque?filtro=REPOR",
    });
  if (semCusto)
    pendencias.push({
      tom: "alerta",
      titulo: `${plural(semCusto, "produto", "produtos")} sem custo cadastrado`,
      detalhe: "O custo entra quando alguém usar o produto num orçamento",
      rotulo: "Ver produtos",
      href: papel === "admin" ? "/mais/pendencias?filtro=SEM_VALOR" : "/estoque?filtro=SEM_VALOR",
    });
  if (licitacoes?.length) {
    const novas = licitacoes.filter((l) => l.status === "NOVA").length;
    const interesse = licitacoes.length - novas;
    pendencias.push({
      tom: "marca",
      titulo: `${plural(licitacoes.length, "licitação", "licitações")} para avaliar`,
      detalhe: [novas ? plural(novas, "nova", "novas") : "", interesse ? `${inteiro(interesse)} com interesse` : ""].filter(Boolean).join(" e "),
      rotulo: "Abrir",
      href: novas ? "/licitacoes" : "/licitacoes?aba=interesse",
    });
  }
  if (enviadosEquipe)
    pendencias.push({
      tom: "marca",
      titulo: `${plural(enviadosEquipe, "orçamento enviado", "orçamentos enviados")} da equipe sem resposta`,
      detalhe: "Enviados há 5 dias ou mais: cobrar retorno do cliente",
      rotulo: "Ver orçamentos",
      href: "/orcamentos?todos=1",
    });

  return {
    numeros,
    pendencias,
    grafico: recentes ? graficoOrcamentos(recentes, p, "Orçamentos emitidos") : null,
    atalhos: [
      { titulo: "Novo orçamento", detalhe: "Começar do zero ou de uma lista", href: "/orcamentos/novo" },
      { titulo: "Entrada de estoque", detalhe: "Lançar recebimento", href: "/estoque/lancar?tipo=ENTRADA" },
      { titulo: "Pedido de compra PAM", detalhe: "Itens acabando", href: "/estoque/compras/pedido-pam" },
      { titulo: "Tabelas de preço", detalhe: "PAM e Angolini", href: "/mais/tabelas" },
      { titulo: "Relatórios", detalhe: "PDF e Excel", href: "/mais/relatorios" },
      papel === "admin"
        ? { titulo: "Equipe", detalhe: "Usuários e setores", href: "/mais/usuarios" }
        : { titulo: "Licitações", detalhe: "Alerta do PNCP", href: "/licitacoes" },
    ],
  };
}

function graficoOrcamentos(recentes: { emitido_em: string }[], p: Periodo, titulo: string): Grafico {
  const doMes = recentes.filter((o) => o.emitido_em >= p.inicioMes).map((o) => o.emitido_em);
  return {
    titulo: `${titulo} em ${nomeMes(p.inicioMes)}`,
    legenda: "Quantidade por dia. Em amarelo, o dia com mais orçamentos.",
    resumo: `${inteiro(doMes.length)} no mês`,
    dias: diasDoMes(p, doMes),
  };
}

async function visaoVendas(sb: Cliente, p: Periodo): Promise<Omit<DadosInicio, "visao" | "mes">> {
  // O RLS já limita orçamentos e pedidos aos do próprio vendedor.
  const [abertos, recentes, pedidos] = await Promise.all([
    orcamentosAbertos(sb, p),
    orcamentosRecentes(sb, p),
    todas<{ etapa: string }>((de, ate) => sb.from("pedidos").select("etapa").not("etapa", "in", "(ENTREGUE,CANCELADO)").order("id").range(de, ate)),
  ]);
  const numeros: Numero[] = [];
  if (abertos) {
    numeros.push({
      rotulo: "Meus orçamentos em aberto",
      valor: inteiro(abertos.quantidade),
      detalhe: moedaCurta(abertos.valor),
      href: "/orcamentos",
    });
    numeros.push({
      rotulo: "Enviados sem resposta",
      valor: inteiro(abertos.semResposta),
      detalhe: "há 5 dias ou mais",
      chip: abertos.semResposta ? { tom: "alerta", texto: "cobrar" } : { tom: "ok", texto: "em dia" },
      href: "/orcamentos",
    });
  }
  if (recentes) numeros.push({ ...cartoesDoMes(recentes, p, "Meus orçamentos no mês"), href: "/orcamentos" });
  if (pedidos) {
    const enviar = pedidos.filter((x) => x.etapa === "PALETIZADO" || x.etapa === "CONFIRMADO" || x.etapa === "PAGO").length;
    numeros.push({
      rotulo: "Meus pedidos em andamento",
      valor: inteiro(pedidos.length),
      detalhe: pedidos.length ? "até a entrega" : "nenhum pedido aberto",
      chip: enviar ? { tom: "ok", texto: `${inteiro(enviar)} para enviar` } : undefined,
      href: "/pedidos",
    });
  }
  return {
    numeros,
    pendencias: [],
    grafico: recentes ? graficoOrcamentos(recentes, p, "Meus orçamentos emitidos") : null,
    atalhos: [
      { titulo: "Novo orçamento", detalhe: "Começar do zero ou de uma lista", href: "/orcamentos/novo" },
      { titulo: "Consultar estoque", detalhe: "Saldo por marca", href: "/estoque" },
      { titulo: "Tabelas de preço", detalhe: "PAM e Angolini", href: "/mais/tabelas" },
      { titulo: "Clientes", detalhe: "Buscar ou cadastrar", href: "/clientes" },
    ],
  };
}

async function graficoMovimentos(sb: Cliente, p: Periodo): Promise<Grafico | null> {
  const movs = await todas<{ ocorrido_em: string }>((de, ate) =>
    sb
      .from("movimentos")
      .select("ocorrido_em")
      .gte("ocorrido_em", `${p.inicioMes}T04:00:00Z`)
      .lt("ocorrido_em", `${p.proximoMes}T04:00:00Z`)
      .order("id").range(de, ate),
  );
  if (!movs) return null;
  const dias = movs.map((m) => hojeCuiaba(new Date(m.ocorrido_em)));
  return {
    titulo: `Movimentos de estoque em ${nomeMes(p.inicioMes)}`,
    legenda: "Entradas, saídas e ajustes por dia. Em amarelo, o dia com mais lançamentos.",
    resumo: `${inteiro(dias.length)} no mês`,
    dias: diasDoMes(p, dias),
  };
}

async function visaoEstoque(sb: Cliente, p: Periodo): Promise<Omit<DadosInicio, "visao" | "mes">> {
  const [repor, negativos, caminho, movs7, grafico] = await Promise.all([
    contarRepor(sb),
    contarNegativos(sb),
    itensACaminho(sb),
    contar(sb.from("movimentos").select("id", { count: "exact", head: true }).gte("ocorrido_em", `${p.seteDias}T04:00:00Z`)),
    graficoMovimentos(sb, p),
  ]);
  const numeros: Numero[] = [];
  if (repor !== null)
    numeros.push({
      rotulo: "Abaixo do mínimo",
      valor: inteiro(repor),
      detalhe: "produtos",
      chip: repor ? { tom: "alerta", texto: "repor" } : { tom: "ok", texto: "tudo certo" },
      href: "/estoque?filtro=REPOR",
    });
  if (negativos !== null)
    numeros.push({
      rotulo: "Saldo negativo",
      valor: inteiro(negativos),
      detalhe: "em alguma marca",
      chip: negativos ? { tom: "perigo", texto: "ajustar" } : { tom: "ok", texto: "tudo certo" },
      href: "/estoque?filtro=NEGATIVO",
    });
  if (caminho) numeros.push(cartaoACaminho(caminho));
  if (movs7 !== null) numeros.push({ rotulo: "Movimentos em 7 dias", valor: inteiro(movs7), detalhe: "entradas, saídas e ajustes", href: "/estoque/dia" });

  const pendencias: PendenciaInicio[] = [];
  if (repor)
    pendencias.push({
      tom: "alerta",
      titulo: `${plural(repor, "produto abaixo", "produtos abaixo")} do estoque mínimo`,
      detalhe: "Avise o gerente para o próximo pedido de compra",
      rotulo: "Ver lista",
      href: "/estoque?filtro=REPOR",
    });
  return {
    numeros,
    pendencias,
    grafico,
    atalhos: [
      { titulo: "Entrada de estoque", detalhe: "Lançar recebimento", href: "/estoque/lancar?tipo=ENTRADA" },
      { titulo: "Saída", detalhe: "Baixa de material", href: "/estoque/lancar?tipo=SAIDA" },
      { titulo: "Lançar em lote", detalhe: "Vários produtos de uma vez", href: "/estoque/lote" },
      { titulo: "Inventário", detalhe: "Contagem por categoria", href: "/estoque/inventario" },
      { titulo: "Conferência do dia", detalhe: "Lançamentos de hoje", href: "/estoque/dia" },
      { titulo: "Compras", detalhe: "Receber pedido a caminho", href: "/estoque/compras" },
    ],
  };
}

async function visaoFinanceiro(sb: Cliente, p: Periodo): Promise<Omit<DadosInicio, "visao" | "mes">> {
  const [pagamentos, confirmados] = await Promise.all([
    todas<{ pedido_id: number; tipo: string; valor: number; vencimento: string | null; recebido_em: string | null }>((de, ate) =>
      sb.from("pedido_pagamentos").select("pedido_id, tipo, valor, vencimento, recebido_em").order("id").range(de, ate),
    ),
    todas<{ id: number; etapa: string }>((de, ate) => sb.from("pedidos").select("id, etapa").is("financeiro_ok_em", null).not("etapa", "in", "(ENTREGUE,CANCELADO)").order("id").range(de, ate)),
  ]);
  const numeros: Numero[] = [];
  let aviso: string | undefined;
  if (pagamentos) {
    const fimMes = somarDias(p.proximoMes, -1);
    const abertos = pagamentos.filter((x) => !x.recebido_em && x.vencimento);
    const doMes = abertos.filter((x) => x.vencimento! >= p.inicioMes && x.vencimento! <= fimMes);
    const vencidas = abertos.filter((x) => x.vencimento! < p.hoje);
    const recebido = pagamentos.filter((x) => x.recebido_em && x.recebido_em >= p.inicioMes && x.recebido_em <= p.fim);
    const soma = (l: typeof pagamentos) => l.reduce((a, x) => a + Number(x.valor ?? 0), 0);
    const vazio = pagamentos.length === 0;
    if (vazio) aviso = "Ainda não há pagamentos lançados nos pedidos. Os números abaixo começam a contar quando o primeiro pedido tiver entrada ou parcelas registradas.";
    numeros.push({
      rotulo: "A receber no mês",
      valor: moedaCurta(soma(doMes)),
      detalhe: vazio ? "nenhum pagamento lançado" : plural(doMes.length, "parcela", "parcelas"),
      href: "/pedidos",
    });
    numeros.push({
      rotulo: "Parcelas vencidas",
      valor: inteiro(vencidas.length),
      detalhe: vencidas.length ? moeda(soma(vencidas)) : "nenhuma vencida",
      chip: vencidas.length ? { tom: "perigo", texto: "cobrar" } : undefined,
      href: "/pedidos",
    });
    if (confirmados) {
      // Pedidos abertos que o Financeiro ainda não conferiu (Victor, 14/12/2026).
      const pendentes = confirmados.length;
      numeros.push({
        rotulo: "Pedidos para conferir",
        valor: inteiro(pendentes),
        detalhe: pendentes ? "pedidos novos sem conferência do financeiro" : "nenhum pedido esperando conferência",
        chip: pendentes ? { tom: "alerta", texto: "conferir" } : undefined,
        href: "/pedidos",
      });
    }
    numeros.push({
      rotulo: `Recebido em ${nomeMes(p.inicioMes)}`,
      valor: moedaCurta(soma(recebido)),
      detalhe: vazio ? "nenhum pagamento lançado" : plural(recebido.length, "recebimento", "recebimentos"),
      href: "/mais/relatorios",
    });
  }
  return {
    numeros,
    pendencias: [],
    grafico: null,
    aviso,
    atalhos: [
      { titulo: "Pedidos", detalhe: "Registrar entrada ou parcela", href: "/pedidos" },
      { titulo: "Relatório a receber", detalhe: "Recebido e a receber", href: "/mais/relatorios" },
      { titulo: "Avisos", detalhe: "O que mudou nos pedidos", href: "/pedidos/avisos" },
      { titulo: "Buscar", detalhe: "Pedido, cliente ou orçamento", href: "/busca" },
    ],
  };
}

/** Logística e Só leitura: visão de consulta, sem custos (o RLS já esconde custos e compras). */
async function visaoConsulta(sb: Cliente, p: Periodo, papel: Papel): Promise<Omit<DadosInicio, "visao" | "mes">> {
  const leitura = papel === "leitura";
  const [pedidos, comSaldo, abertos, recentes, grafico] = await Promise.all([
    todas<{ etapa: string; numero: number; cliente_nome: string | null; id: number; prazo_entrega: string | null }>((de, ate) =>
      sb.from("pedidos").select("id, numero, cliente_nome, etapa, prazo_entrega").not("etapa", "in", "(ENTREGUE,CANCELADO)").order("id").range(de, ate),
    ),
    contar(sb.from("estoque_produtos").select("id", { count: "exact", head: true }).gt("saldo", 0)),
    leitura ? orcamentosAbertos(sb, p) : Promise.resolve(null),
    leitura ? orcamentosRecentes(sb, p) : Promise.resolve(null),
    leitura ? Promise.resolve(null) : graficoMovimentos(sb, p),
  ]);
  const numeros: Numero[] = [];
  if (abertos)
    numeros.push({ rotulo: "Orçamentos em aberto", valor: moedaCurta(abertos.valor), detalhe: plural(abertos.quantidade, "orçamento", "orçamentos"), href: "/orcamentos?todos=1" });
  if (recentes) numeros.push(cartoesDoMes(recentes, p, "Orçamentos no mês"));
  const pendencias: PendenciaInicio[] = [];
  if (pedidos) {
    const enviar = pedidos.filter((x) => x.etapa === "PALETIZADO" || x.etapa === "CONFIRMADO" || x.etapa === "PAGO");
    const enviados = pedidos.filter((x) => x.etapa === "ENVIADO").length;
    const atrasados = pedidos.filter((x) => x.prazo_entrega && x.prazo_entrega < p.hoje && x.etapa !== "ENVIADO").length;
    if (!leitura) {
      numeros.push({ rotulo: "Para enviar", valor: inteiro(enviar.length), detalhe: "pedidos em paletização", href: "/pedidos" });
      numeros.push({ rotulo: "Em trânsito", valor: inteiro(enviados), detalhe: "enviados, aguardando entrega", href: "/pedidos" });
      numeros.push({
        rotulo: "Entrega atrasada",
        valor: inteiro(atrasados),
        detalhe: "prazo vencido e não retirado",
        chip: atrasados ? { tom: "perigo", texto: "atenção" } : { tom: "ok", texto: "em dia" },
        href: "/pedidos",
      });
      for (const x of enviar)
        pendencias.push({
          tom: x.prazo_entrega && x.prazo_entrega < p.hoje ? "perigo" : "ok",
          titulo: `Pedido ${x.numero} · ${x.cliente_nome ?? "sem cliente"}`,
          detalhe: x.prazo_entrega ? `Pago: enviar até ${x.prazo_entrega.slice(8, 10)}/${x.prazo_entrega.slice(5, 7)}` : "Pago: pronto para enviar",
          rotulo: "Enviar",
          href: `/pedidos/${x.id}`,
        });
    } else {
      numeros.push({ rotulo: "Pedidos em andamento", valor: inteiro(pedidos.length), detalhe: "até a entrega", href: "/pedidos" });
    }
  }
  if (comSaldo !== null) numeros.push({ rotulo: "Produtos com saldo", valor: inteiro(comSaldo), detalhe: "no estoque", href: "/estoque" });
  return {
    numeros: numeros.slice(0, 4),
    pendencias,
    grafico: recentes ? graficoOrcamentos(recentes, p, "Orçamentos emitidos") : grafico,
    atalhos: leitura
      ? [
          { titulo: "Estoque", detalhe: "Saldo por marca", href: "/estoque" },
          { titulo: "Orçamentos", detalhe: "Todos os orçamentos", href: "/orcamentos?todos=1" },
          { titulo: "Pedidos", detalhe: "Etapas e entregas", href: "/pedidos" },
          { titulo: "Relatórios", detalhe: "PDF e Excel", href: "/mais/relatorios" },
        ]
      : [
          { titulo: "Pedidos", detalhe: "NF, rastreio e entrega", href: "/pedidos" },
          { titulo: "Consultar estoque", detalhe: "Saldo por marca", href: "/estoque" },
          { titulo: "Avisos", detalhe: "O que mudou nos pedidos", href: "/pedidos/avisos" },
          { titulo: "Buscar", detalhe: "Pedido, cliente ou produto", href: "/busca" },
        ],
  };
}

/** Agrupa e soma; devolve as N maiores e o que sobrou. */
function agrupar<T>(linhas: T[], chave: (l: T) => string, valor: (l: T) => number, n: number) {
  const m = new Map<string, number>();
  for (const l of linhas) m.set(chave(l), (m.get(chave(l)) ?? 0) + valor(l));
  const tudo = [...m.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const resto = tudo.slice(n);
  return { topo: tudo.slice(0, n), restoQtd: resto.length, restoSoma: resto.reduce((a, [, v]) => a + v, 0) };
}

async function barrasDaVisao(sb: Cliente, visao: Visao): Promise<BarrasInicio | null> {
  if (visao === "gerente") {
    const l = await todas<{ categoria: string | null; valor_total: number | null }>((de, ate) =>
      sb.from("estoque_valorizado").select("categoria, valor_total").gt("saldo", 0).order("id").range(de, ate),
    );
    if (!l || !l.some((x) => x.valor_total !== null)) return null;
    const g = agrupar(l, (x) => x.categoria ?? "Sem categoria", (x) => Number(x.valor_total ?? 0), 6);
    return {
      titulo: "Valor em estoque por categoria",
      extra: "custo com IPI",
      dados: g.topo.map(([r, v]) => ({ rotulo: r, valor: v, texto: moedaCurta(v) })),
      rodape: g.restoQtd ? `+ ${plural(g.restoQtd, "outra categoria", "outras categorias")}: ${moedaCurta(g.restoSoma)}` : undefined,
      vazio: "Nenhum produto com saldo e custo.",
      href: "/mais/relatorios",
    };
  }
  if (visao === "vendas") {
    const l = await todas<{ status: string }>((de, ate) => sb.from("orcamentos").select("status").eq("atual", true).order("id").range(de, ate));
    if (!l) return null;
    const g = agrupar(l, (x) => x.status, () => 1, 5);
    return {
      titulo: "Meus orçamentos por situação",
      extra: plural(l.length, "orçamento", "orçamentos"),
      dados: g.topo.map(([r, v]) => ({ rotulo: NOME_STATUS[r as keyof typeof NOME_STATUS] ?? r, valor: v, texto: inteiro(v) })),
      vazio: "Você ainda não tem orçamentos.",
      href: "/orcamentos",
    };
  }
  if (visao === "estoque") {
    const l = await todas<{ categoria: string | null }>((de, ate) =>
      sb.from("estoque_produtos").select("categoria").eq("status", "REPOR").eq("em_revisao", false).order("id").range(de, ate),
    );
    if (!l) return null;
    const g = agrupar(l, (x) => x.categoria ?? "Sem categoria", () => 1, 6);
    return {
      titulo: "Abaixo do mínimo por categoria",
      extra: plural(l.length, "produto", "produtos"),
      dados: g.topo.map(([r, v]) => ({ rotulo: r, valor: v, texto: inteiro(v) })),
      rodape: g.restoQtd ? `+ ${plural(g.restoQtd, "outra categoria", "outras categorias")}: ${inteiro(g.restoSoma)}` : undefined,
      vazio: "Nenhum produto abaixo do mínimo.",
      href: "/estoque?filtro=REPOR",
    };
  }
  // Financeiro, Logística e Só leitura: pedidos abertos por etapa.
  const l = await todas<{ etapa: Etapa }>((de, ate) => sb.from("pedidos").select("etapa").not("etapa", "in", "(ENTREGUE,CANCELADO)").order("id").range(de, ate));
  if (!l) return null;
  const ordem: Etapa[] = ["VENDIDO", "CONFERENCIA", "FABRICACAO", "PALETIZADO", "ENVIADO"];
  return {
    titulo: "Pedidos em andamento por etapa",
    extra: plural(l.length, "pedido", "pedidos"),
    dados: l.length ? ordem.map((e) => ({ rotulo: NOME_ETAPA[e], valor: l.filter((x) => x.etapa === e).length, texto: inteiro(l.filter((x) => x.etapa === e).length) })) : [],
    vazio: "Nenhum pedido em andamento. O pedido nasce quando um orçamento é marcado como “Aprovado (vendeu)”.",
    href: "/pedidos",
  };
}

/** Pendências da função minhas_pendencias() (já filtradas por papel no banco). */
async function pendenciasDoBanco(sb: Cliente): Promise<PendenciaInicio[]> {
  const { data } = await sb.rpc("minhas_pendencias");
  return (data ?? []).map((x) => ({
    titulo: x.titulo,
    detalhe: x.detalhe,
    rotulo: x.rotulo,
    href: x.href,
    tom: (x.tom in ORDEM_TOM ? x.tom : "marca") as Tom,
  }));
}

export async function carregarInicio(papel: Papel, usuarioId: string, mes?: string): Promise<DadosInicio> {
  const sb = await clienteServidor();
  const p = periodo(mes);
  const visao = visaoDoPapel(papel);
  const [dados, doBanco, barras, meta] = await Promise.all([
    visao === "gerente"
      ? visaoGerente(sb, p, papel, usuarioId)
      : visao === "vendas"
        ? visaoVendas(sb, p)
        : visao === "estoque"
          ? visaoEstoque(sb, p)
          : visao === "financeiro"
            ? visaoFinanceiro(sb, p)
            : visaoConsulta(sb, p, papel),
    pendenciasDoBanco(sb),
    barrasDaVisao(sb, visao),
    visao === "gerente" ? carregarMeta(sb, p.inicioMes, p.proximoMes, p.hoje).catch(() => null) : Promise.resolve(null),
  ]);
  // Função do banco primeiro (pedidos e orçamentos um a um), depois os resumos; ordenado por severidade.
  // O banco já avisa saldo negativo para o Estoque: não repetir.
  const extras = dados.pendencias.filter((x) => !doBanco.some((b) => b.href === x.href));
  const pendencias = [...doBanco, ...extras]
    .map((x, i) => ({ x, i }))
    .sort((a, b) => ORDEM_TOM[a.x.tom] - ORDEM_TOM[b.x.tom] || a.i - b.i)
    .map(({ x }) => x);
  return { visao, mes: mesDoPeriodo(p), ...dados, barras, pendencias, meta };
}
