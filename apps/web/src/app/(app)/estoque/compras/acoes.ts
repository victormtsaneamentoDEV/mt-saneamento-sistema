"use server";

import { revalidatePath } from "next/cache";
import { lancaEstoque, registraCompra } from "@/lib/papeis";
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
