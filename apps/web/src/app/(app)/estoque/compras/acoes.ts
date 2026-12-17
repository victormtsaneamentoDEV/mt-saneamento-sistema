"use server";

import { revalidatePath } from "next/cache";
import { lerXmlNfe } from "@/lib/nfe";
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
  /papel|Admin|nota fiscal|falta chegar|recebida ou cancelada|pelo menos|Nenhuma quantidade|não é desta|rascunho|Desconto|desconto/i.test(m)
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
  itens: Array<{ itemId: number; quantidade: number; nota?: string }>;
}): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (!lancaEstoque(s.papel)) return { erro: "Só Admin, Gerente ou Estoque lançam a entrada da compra." };
  const itens = d.itens.filter((i) => i.quantidade > 0);
  if (!itens.length) return { erro: "Nenhuma quantidade para receber." };
  const nfs = [...new Set(itens.map((i) => (i.nota?.trim() || d.nota.trim())))];
  if (nfs.some((n) => !n)) return { erro: "Informe a nota fiscal." };
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("receber_compra", {
    compra: d.compraId,
    itens: itens.map((i) => ({ item_id: i.itemId, quantidade: i.quantidade, nota: i.nota?.trim() || null })),
    nota: d.nota.trim(),
  });
  if (error) return { erro: erroBanco(error.message) };
  revalidatePath(`/estoque/compras/${d.compraId}`);
  revalidatePath("/estoque/compras");
  revalidatePath("/estoque");
  revalidatePath("/estoque/notas");
  revalidatePath("/");
  return { ok: `Entrada lançada no estoque: ${data} ${data === 1 ? "item" : "itens"} (${nfs.length === 1 ? "NF" : "NFs"} ${nfs.join(", ")}).` };
}

/** Guarda o XML das NFs no pedido de compra (não preenche itens; a quantidade é digitada). */
export async function anexarNotasCompra(compraId: number, fd: FormData): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (!lancaEstoque(s.papel)) return { erro: "Só Admin, Gerente ou Estoque anexam notas." };
  const arquivos = fd.getAll("xml").filter((f): f is File => f instanceof File && f.size > 0);
  const supabase = await clienteServidor();
  const ok: string[] = [];
  const erros: string[] = [];
  for (const f of arquivos) {
    if (!/\.xml$/i.test(f.name) || f.size > 5 * 1024 * 1024) {
      erros.push(`${f.name}: não é XML.`);
      continue;
    }
    const xml = await f.text();
    const n = lerXmlNfe(xml);
    if ("erro" in n) {
      erros.push(`${f.name}: ${n.erro}`);
      continue;
    }
    const fornecedor = xml.match(/<(?:\w+:)?emit[\s>][\s\S]*?<(?:\w+:)?xNome>([^<]*)</)?.[1] ?? null;
    const { error } = await supabase.rpc("anexar_nota_compra", {
      compra: compraId,
      nota: { numero: n.numero, chave: n.chave, fornecedor, valor: n.valor, emitida_em: n.emitidaEm, xml },
    });
    if (error) erros.push(error.message.replace(/^.*?ERROR:\s*/i, ""));
    else ok.push(`NF ${n.numero}`);
  }
  revalidatePath(`/estoque/compras/${compraId}`);
  if (erros.length) return { erro: erros.join(" ") + (ok.length ? ` Anexadas: ${ok.join(", ")}.` : "") };
  return { ok: `Anexada${ok.length > 1 ? "s" : ""}: ${ok.join(", ")}.` };
}

export async function removerNotaCompra(notaId: number, compraId: number): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (!lancaEstoque(s.papel)) return { erro: "Só Admin, Gerente ou Estoque removem notas." };
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("remover_nota_compra", { nota: notaId });
  if (error) return { erro: "Não foi possível remover. Tente de novo." };
  revalidatePath(`/estoque/compras/${compraId}`);
  return { ok: "Nota removida." };
}

export async function desfazerEntrada(compraId: number, nota: string): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (!lancaEstoque(s.papel)) return { erro: "Só Admin, Gerente ou Estoque desfazem a entrada." };
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("desfazer_entrada_compra", { compra: compraId, nota });
  if (error) return { erro: erroBanco(error.message) };
  revalidatePath(`/estoque/compras/${compraId}`);
  revalidatePath("/estoque/compras");
  revalidatePath("/estoque");
  return { ok: `Entrada da ${nota} desfeita. Os itens voltaram a ficar a caminho.` };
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
  /** Desconto da PAM escolhido na tela (0,10 = 10%). */
  desconto: number;
}): Promise<{ erro?: string; id?: number }> {
  const s = await exigirSessaoAtiva();
  if (!fazPedidoPam(s.papel)) return { erro: "O pedido de compra PAM é feito por Admin ou Gerente." };
  const itens = d.itens.filter((i) => i.quantidade > 0);
  if (!itens.length) return { erro: "Coloque a quantidade em pelo menos um item." };
  if (d.previsao && !/^\d{4}-\d{2}-\d{2}$/.test(d.previsao)) return { erro: "Previsão de chegada inválida." };
  if (!(d.desconto >= 0 && d.desconto < 0.5)) return { erro: "Desconto de 0 a 49,99%." };
  const desconto = Math.round(d.desconto * 10000) / 10000;
  const supabase = await clienteServidor();
  const [{ tabelaPamVigente }, { data: prods }, { data: pam }] = await Promise.all([
    import("@/lib/compras/dados-pedido"),
    supabase.from("produtos").select("id, descricao, codigo_sap").in("id", itens.map((i) => i.produtoId)),
    supabase.from("marcas").select("id").eq("nome", "PAM").maybeSingle(),
  ]);
  const tab = await tabelaPamVigente();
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
      return { produto_id: i.produtoId, marca_id: pam.id, quantidade: i.quantidade, custo_com_ipi: Math.round(t * (1 - desconto) * 10000) / 10000 };
    }),
    previsao: d.previsao || undefined,
    observacoes: d.observacoes || undefined,
  });
  if (error || !id) return { erro: erroBanco(error?.message ?? "") };
  const { error: e2 } = await supabase.rpc("numerar_pedido_compra", { compra: id, desconto });
  if (e2) return { erro: "A compra foi gravada, mas o número do pedido não. Abra a compra e tente de novo." };
  revalidatePath("/estoque/compras");
  revalidatePath("/estoque");
  return { id };
}

/** Pedido PAM já gerado (nada recebido): troca o desconto e recalcula os preços, para bater com o que a PAM mandou. */
export async function mudarDescontoCompra(compraId: number, descontoPct: string): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (!fazPedidoPam(s.papel)) return { erro: "O desconto do pedido é mudado por Admin ou Gerente." };
  const pct = Number(String(descontoPct).replace("%", "").replace(",", ".").trim());
  if (!Number.isFinite(pct) || pct < 0 || pct >= 50) return { erro: "Desconto de 0 a 49,99%." };
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("mudar_desconto_compra", { compra: compraId, desconto: Math.round(pct * 100) / 10000 });
  if (error) return { erro: erroBanco(error.message) };
  revalidatePath(`/estoque/compras/${compraId}`);
  revalidatePath("/estoque/compras");
  return { ok: `Desconto de ${String(pct).replace(".", ",")}% aplicado. Total do pedido: ${Number(data).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}.` };
}

/** Item colocado à mão no pedido PAM: preço de tabela (sem desconto) e figura pela tabela PAM vigente. */
export async function precoPamDoProduto(produtoId: string): Promise<{ preco: number | null; figura: string; sap: string | null }> {
  const s = await exigirSessaoAtiva();
  if (!fazPedidoPam(s.papel)) return { preco: null, figura: "", sap: null };
  const supabase = await clienteServidor();
  const { tabelaPamVigente } = await import("@/lib/compras/dados-pedido");
  const [{ data: p }, tab] = await Promise.all([supabase.from("produtos").select("codigo_sap").eq("id", produtoId).maybeSingle(), tabelaPamVigente()]);
  if (!p?.codigo_sap || !tab) return { preco: null, figura: "", sap: p?.codigo_sap ?? null };
  const { data: t } = await supabase.from("tabelas_preco_itens").select("preco_com_ipi, figura").eq("tabela_id", tab.id).eq("codigo", p.codigo_sap).maybeSingle();
  return { preco: t?.preco_com_ipi == null ? null : Number(t.preco_com_ipi), figura: t?.figura ?? "", sap: p.codigo_sap };
}

/** Rascunho → pedido "a caminho" com número (Victor, 26/11/2026: "coloque como rascunho para eu analisar e depois confirmar"). */
export async function confirmarCompra(compraId: number): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (!fazPedidoPam(s.papel)) return { erro: "O pedido é confirmado por Admin ou Gerente." };
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("confirmar_compra", { compra: compraId });
  if (error) return { erro: erroBanco(error.message) };
  revalidatePath(`/estoque/compras/${compraId}`);
  revalidatePath("/estoque/compras");
  revalidatePath("/estoque");
  return { ok: data ? `Pedido confirmado: nº ${String(data).padStart(3, "0")}. Agora está a caminho.` : "Pedido confirmado. Agora está a caminho." };
}

/** Desconto de UM item do pedido (vazio = volta ao desconto do pedido). */
export async function mudarDescontoItem(itemId: number, compraId: number, descontoPct: string): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (!fazPedidoPam(s.papel)) return { erro: "O desconto do pedido é mudado por Admin ou Gerente." };
  const t = String(descontoPct).replace("%", "").replace(",", ".").trim();
  const pct = t === "" ? null : Number(t);
  if (pct !== null && (!Number.isFinite(pct) || pct < 0 || pct >= 60)) return { erro: "Desconto de 0 a 59,99% (vazio = o do pedido)." };
  const supabase = await clienteServidor();
  // null = volta ao desconto do pedido (a função aceita; o gerador de tipos marca o argumento como obrigatório).
  const desconto = (pct === null ? null : Math.round(pct * 1e6) / 1e8) as number;
  const { data, error } = await supabase.rpc("mudar_desconto_item", { item: itemId, desconto });
  if (error) return { erro: erroBanco(error.message) };
  revalidatePath(`/estoque/compras/${compraId}`);
  return { ok: `Desconto do item aplicado. Total do pedido: ${Number(data).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}.` };
}
