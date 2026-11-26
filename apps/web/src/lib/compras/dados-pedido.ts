import "server-only";
import { clienteServidor } from "@/lib/supabase/servidor";
import { calcularPedido, type DadosPedido, type ItemTabelaPam } from "./pedido-pam";

export interface ConfigPedidoPam {
  desconto: number;
  condicoes: string;
}

export async function configPedidoPam(): Promise<ConfigPedidoPam> {
  const supabase = await clienteServidor();
  const { data } = await supabase.from("configuracoes").select("valor").eq("chave", "pedido_compra_pam").maybeSingle();
  const v = (data?.valor ?? {}) as { desconto?: number; condicoes?: string };
  return { desconto: Number(v.desconto ?? 0.09), condicoes: v.condicoes ?? "" };
}

/** Id da tabela PAM CIF vigente (a "planilha nova" de onde o PROCV pega os itens). */
export async function tabelaPamVigente(): Promise<{ id: number; emitida: string } | null> {
  const supabase = await clienteServidor();
  const { data } = await supabase
    .from("tabelas_preco")
    .select("id, emitida_em, modalidade, marca_id")
    .eq("marca_id", 1)
    .eq("modalidade", "CIF")
    .order("emitida_em", { ascending: false })
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ? { id: data.id, emitida: data.emitida_em } : null;
}

/** Tabela inteira (a API devolve no máximo 1.000 linhas por vez). */
export async function itensTabelaPam(tabelaId: number): Promise<ItemTabelaPam[]> {
  const supabase = await clienteServidor();
  const todos: ItemTabelaPam[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase
      .from("tabelas_preco_itens")
      .select("codigo, item_tabela, grupo, figura, usina, aplicacao, ncm, unidade, peso, icms, ipi, preco_sem_ipi, preco_com_ipi")
      .eq("tabela_id", tabelaId)
      .order("item_tabela")
      .order("codigo")
      .range(de, de + 999);
    if (error) throw new Error("Não foi possível ler a tabela PAM.");
    const n = (v: number | string | null) => (v === null ? null : Number(v));
    for (const t of data ?? [])
      todos.push({
        codigo: t.codigo,
        item: t.item_tabela,
        grupo: t.grupo,
        figura: t.figura,
        usina: t.usina,
        aplicacao: t.aplicacao,
        ncm: t.ncm,
        unidade: t.unidade,
        peso: n(t.peso),
        icms: n(t.icms),
        ipi: n(t.ipi),
        semIpi: n(t.preco_sem_ipi),
        comIpi: n(t.preco_com_ipi),
      });
    if (!data || data.length < 1000) break;
  }
  return todos;
}

export const numeroPedido = (numero: number, ano: number) => `${String(numero).padStart(3, "0")}/${ano}`;
export const nomeArquivoPedido = (numero: number, ano: number, ext: string) =>
  `PEDIDO DE COMPRA - Nº ${String(numero).padStart(3, "0")} - ${ano} - SG.${ext}`;

/** Monta tudo o que o Excel e o PDF precisam de uma compra numerada. */
export async function carregarPedido(compraId: number) {
  const supabase = await clienteServidor();
  const [{ data: c }, { data: itens }, cfg, tab] = await Promise.all([
    supabase.from("compras").select("id, numero_pedido, ano_pedido, desconto, criado_em, status").eq("id", compraId).maybeSingle(),
    supabase.from("compra_itens").select("ordem, quantidade, desconto, produtos(codigo, codigo_sap)").eq("compra_id", compraId).order("ordem"),
    configPedidoPam(),
    tabelaPamVigente(),
  ]);
  // Rascunho ainda não tem número: o arquivo sai como "RASCUNHO" para conferir (Victor, 26/11/2026).
  const rascunho = c?.status === "RASCUNHO";
  if (!c || (!rascunho && (!c.numero_pedido || !c.ano_pedido)) || !tab) return null;
  const tabela = await itensTabelaPam(tab.id);
  const dados: DadosPedido = {
    numero: c.numero_pedido && c.ano_pedido ? numeroPedido(c.numero_pedido, c.ano_pedido) : "RASCUNHO",
    data: new Date(c.criado_em),
    desconto: Number(c.desconto ?? cfg.desconto),
    condicoes: cfg.condicoes,
    itens: (itens ?? []).map((i) => ({
      codigo: i.produtos?.codigo_sap ?? i.produtos?.codigo ?? "",
      quantidade: Number(i.quantidade),
      desconto: i.desconto === null ? null : Number(i.desconto),
    })),
  };
  const calc = calcularPedido(dados.itens, new Map(tabela.map((t) => [t.codigo, t])), dados.desconto);
  return { compra: c, dados, tabela, calc };
}
