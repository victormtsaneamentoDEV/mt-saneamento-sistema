"use server";

import { revalidatePath } from "next/cache";
import { fazPedidoPam, lancaEstoque, registraCompra } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export interface ItemCompraNovo {
  produtoId: string;
  marcaId: number;
  quantidade: number;
  custo: number | null;
}

const erroBanco = (m: string) =>
  /papel|Admin|nota fiscal|falta chegar|recebida ou cancelada|pelo menos|Nenhuma quantidade|não é desta/i.test(m)
    ? m.replace(/^.*?ERROR:\s*/i, "")
    : "Não foi possível gravar. Tente de novo.";

/** Registra a compra (pedido ao fornecedor): fica "a caminho" até chegar. */
export async function criarCompra(d: {
  fornecedor: string;
  pedidoFornecedor: string;
  previsao: string;
  observacoes: string;
  itens: ItemCompraNovo[];
}): Promise<{ erro?: string; id?: number }> {
  const s = await exigirSessaoAtiva();
  if (!registraCompra(s.papel)) return { erro: "Seu papel não permite registrar compras." };
  if (d.fornecedor.trim().length < 2) return { erro: "Informe o fornecedor." };
  if (!d.itens.length) return { erro: "Adicione pelo menos um item." };
  if (d.itens.some((i) => !(i.quantidade > 0))) return { erro: "Todas as quantidades precisam ser maiores que zero." };
  if (d.previsao && !/^\d{4}-\d{2}-\d{2}$/.test(d.previsao)) return { erro: "Previsão de chegada inválida." };
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("criar_compra", {
    fornecedor: d.fornecedor,
    itens: d.itens.map((i) => ({ produto_id: i.produtoId, marca_id: i.marcaId, quantidade: i.quantidade, custo_com_ipi: i.custo })),
    pedido_fornecedor: d.pedidoFornecedor || undefined,
    previsao: d.previsao || undefined,
    observacoes: d.observacoes || undefined,
  });
  if (error || !data) return { erro: erroBanco(error?.message ?? "") };
  revalidatePath("/estoque/compras");
  revalidatePath("/estoque");
  return { id: data };
}

/** Chegou (tudo ou parte): lança ENTRADA no estoque com a NF e atualiza o que falta. */
export async function receberCompra(d: {
  compraId: number;
  nota: string;
  itens: Array<{ itemId: number; quantidade: number }>;
}): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (!lancaEstoque(s.papel)) return { erro: "Só Admin, Gerente ou Estoque lançam a entrada da compra." };
  if (!d.nota.trim()) return { erro: "Informe a nota fiscal." };
  const itens = d.itens.filter((i) => i.quantidade > 0);
  if (!itens.length) return { erro: "Nenhuma quantidade para receber." };
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("receber_compra", {
    compra: d.compraId,
    itens: itens.map((i) => ({ item_id: i.itemId, quantidade: i.quantidade })),
    nota: d.nota.trim(),
  });
  if (error) return { erro: erroBanco(error.message) };
  revalidatePath(`/estoque/compras/${d.compraId}`);
  revalidatePath("/estoque/compras");
  revalidatePath("/estoque");
  revalidatePath("/");
  return { ok: `Entrada lançada no estoque: ${data} ${data === 1 ? "item" : "itens"} (NF ${d.nota.trim()}).` };
}

export async function cancelarCompra(compraId: number): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (!registraCompra(s.papel)) return { erro: "Seu papel não permite cancelar compras." };
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("cancelar_compra", { compra: compraId });
  if (error) return { erro: erroBanco(error.message) };
  revalidatePath(`/estoque/compras/${compraId}`);
  revalidatePath("/estoque/compras");
  revalidatePath("/estoque");
  return { ok: "Compra cancelada. O que não chegou deixou de estar a caminho." };
}

/**
 * Pedido de compra PAM: grava a compra (fornecedor PAM, entra na marca PAM, custo = tabela vigente com o desconto)
 * e dá o número do pedido (continua a numeração da planilha). Só itens com código SAP da tabela PAM vigente.
 */
export async function criarPedidoPam(d: {
  itens: Array<{ produtoId: string; quantidade: number }>;
  previsao: string;
  observacoes: string;
}): Promise<{ erro?: string; id?: number }> {
  const s = await exigirSessaoAtiva();
  if (!fazPedidoPam(s.papel)) return { erro: "O pedido de compra PAM é feito por Admin, Gerente ou Vendas." };
  const itens = d.itens.filter((i) => i.quantidade > 0);
  if (!itens.length) return { erro: "Coloque a quantidade em pelo menos um item." };
  if (d.previsao && !/^\d{4}-\d{2}-\d{2}$/.test(d.previsao)) return { erro: "Previsão de chegada inválida." };
  const supabase = await clienteServidor();
  const [{ configPedidoPam, tabelaPamVigente }, { data: prods }, { data: pam }] = await Promise.all([
    import("@/lib/compras/dados-pedido"),
    supabase.from("produtos").select("id, descricao, codigo_sap").in("id", itens.map((i) => i.produtoId)),
    supabase.from("marcas").select("id").eq("nome", "PAM").maybeSingle(),
  ]);
  const [cfg, tab] = await Promise.all([configPedidoPam(), tabelaPamVigente()]);
  if (!tab || !pam) return { erro: "Tabela PAM vigente não encontrada." };
  const porId = new Map((prods ?? []).map((p) => [p.id, p]));
  const sap = [...new Set((prods ?? []).map((p) => p.codigo_sap).filter((c): c is string => !!c))];
  const { data: precos } = sap.length
    ? await supabase.from("tabelas_preco_itens").select("codigo, preco_com_ipi").eq("tabela_id", tab.id).in("codigo", sap)
    : { data: [] as Array<{ codigo: string; preco_com_ipi: number | null }> };
  const preco = new Map((precos ?? []).map((p) => [p.codigo, Number(p.preco_com_ipi)]));
  const fora = itens.filter((i) => !preco.has(porId.get(i.produtoId)?.codigo_sap ?? ""));
  if (fora.length)
    return {
      erro: `Sem código SAP da tabela PAM: ${fora.map((i) => porId.get(i.produtoId)?.descricao ?? "?").join(", ")}. Coloque o código no Ajuste do produto ou tire do pedido.`,
    };
  const { data: id, error } = await supabase.rpc("criar_compra", {
    fornecedor: "PAM",
    itens: itens.map((i) => {
      const t = preco.get(porId.get(i.produtoId)!.codigo_sap!)!;
      return { produto_id: i.produtoId, marca_id: pam.id, quantidade: i.quantidade, custo_com_ipi: Math.round(t * (1 - cfg.desconto) * 10000) / 10000 };
    }),
    previsao: d.previsao || undefined,
    observacoes: d.observacoes || undefined,
  });
  if (error || !id) return { erro: erroBanco(error?.message ?? "") };
  const { error: e2 } = await supabase.rpc("numerar_pedido_compra", { compra: id });
  if (e2) return { erro: "A compra foi gravada, mas o número do pedido não. Abra a compra e tente de novo." };
  revalidatePath("/estoque/compras");
  revalidatePath("/estoque");
  return { id };
}
