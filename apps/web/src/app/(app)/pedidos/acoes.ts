"use server";

import { revalidatePath } from "next/cache";
import { dividirParcelas } from "@mt-saneamento/regras";
import { conduzPedidos, confereFinanceiro, type Etapa, type SituacaoItem } from "@/lib/pedidos";
import { hojeCuiaba } from "@/lib/datas";
import { enviarPushesPendentes } from "@/lib/push";
import { lerQuantidade } from "@/lib/quantidade";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

type R = { erro?: string; ok?: string };

/** Mensagem do banco sem o código técnico. */
function limpar(msg: string): string {
  return msg.replace(/^.*?ERROR:\s*/i, "").replace(/\s*\(SQLSTATE.*$/, "") || "Não deu certo. Tente de novo.";
}

async function exigirVendas() {
  const s = await exigirSessaoAtiva();
  if (!conduzPedidos(s.papel)) throw new Error("Só Vendas, Gerente ou Admin conduzem pedidos.");
  return s;
}

export async function mudarEtapa(d: { pedidoId: number; para: Etapa; texto?: string; nf?: string; transportadora?: string; rastreio?: string; destino?: string }): Promise<R> {
  // Cada setor avança a própria etapa (Victor, 14/12/2026): quem pode o quê é conferido no banco.
  await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  if (d.para === "ENVIADO" && d.destino !== undefined) {
    const { error: e1 } = await supabase.rpc("definir_destino_pedido", { ped: d.pedidoId, novo: d.destino });
    if (e1) return { erro: limpar(e1.message) };
  }
  const { error } = await supabase.rpc("mudar_etapa_pedido", {
    ped: d.pedidoId,
    para: d.para,
    texto: d.texto || undefined,
    nota_fiscal: d.nf || undefined,
    transportadora: d.transportadora || undefined,
    codigo_rastreio: d.rastreio || undefined,
  });
  if (error) return { erro: limpar(error.message) };
  await enviarPushesPendentes();
  revalidatePath(`/pedidos/${d.pedidoId}`);
  revalidatePath("/pedidos");
  revalidatePath("/estoque");
  return {};
}

export async function voltarParaOrcamento(pedidoId: number): Promise<R & { orcamentoId?: number }> {
  // Victor, 15/12/2026: pedido saiu com valor errado → volta o orçamento a rascunho para editar e aprovar de novo.
  await exigirVendas();
  const supabase = await clienteServidor();
  const { data: ped } = await supabase.from("pedidos").select("orcamento_id").eq("id", pedidoId).maybeSingle();
  const { error } = await supabase.rpc("voltar_pedido_para_orcamento", { ped: pedidoId });
  if (error) return { erro: limpar(error.message) };
  revalidatePath("/pedidos");
  revalidatePath("/orcamentos");
  revalidatePath("/estoque");
  return { orcamentoId: ped?.orcamento_id ?? undefined };
}

export async function definirItem(d: { itemId: number; pedidoId: number; situacao: SituacaoItem; produtoId?: string; marcaId?: number }): Promise<R> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("definir_item_pedido", {
    item: d.itemId,
    nova: d.situacao,
    produto: d.produtoId,
    marca: d.marcaId,
  });
  if (error) return { erro: limpar(error.message) };
  revalidatePath(`/pedidos/${d.pedidoId}`);
  return {};
}

/** Financeiro conferiu o pedido (não trava; avisa o vendedor). */
export async function conferirFinanceiro(d: { pedidoId: number; texto?: string }): Promise<R> {
  const s = await exigirSessaoAtiva();
  if (!confereFinanceiro(s.papel)) return { erro: "Só o Financeiro (ou Gerente/Admin) marca a conferência." };
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("financeiro_conferir_pedido", { ped: d.pedidoId, texto: d.texto?.trim() || undefined });
  if (error) return { erro: limpar(error.message) };
  await enviarPushesPendentes();
  revalidatePath(`/pedidos/${d.pedidoId}`);
  revalidatePath("/");
  return { ok: "Conferência registrada." };
}

export async function salvarDadosPedido(d: { pedidoId: number; prazo: string; nf: string; transportadora: string; rastreio: string; destino: string }): Promise<R> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  if (d.prazo && !/^\d{4}-\d{2}-\d{2}$/.test(d.prazo)) return { erro: "Data de entrega inválida." };
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("atualizar_dados_pedido", {
    ped: d.pedidoId,
    prazo: (d.prazo || null) as unknown as string,
    nota_fiscal: d.nf,
    transportadora: d.transportadora,
    codigo_rastreio: d.rastreio,
  });
  if (error) return { erro: limpar(error.message) };
  const { error: e2 } = await supabase.rpc("definir_destino_pedido", { ped: d.pedidoId, novo: d.destino });
  if (e2) return { erro: limpar(e2.message) };
  revalidatePath(`/pedidos/${d.pedidoId}`);
  return { ok: "Salvo." };
}

export async function comentar(d: { pedidoId: number; texto: string }): Promise<R> {
  const s = await exigirSessaoAtiva();
  if (!d.texto.trim()) return { erro: "Escreva o comentário." };
  const supabase = await clienteServidor();
  const { error } = await supabase
    .from("pedido_eventos")
    .insert({ pedido_id: d.pedidoId, tipo: "COMENTARIO", texto: d.texto.trim().slice(0, 1000), usuario_id: s.usuarioId });
  if (error) return { erro: "O comentário não foi salvo. Tente de novo." };
  revalidatePath(`/pedidos/${d.pedidoId}`);
  return {};
}

/* ------------------------------------------------ Pagamentos ------------------------------------------------ */

// Igual ao banco (permissões por setor, 30/11/2026): Admin, Gerente e Financeiro.
const PAGA = new Set(["admin", "gerente", "financeiro"]);

/** À vista, ou entrada + N parcelas mensais (3 a 12); valores fecham o total centavo a centavo. */
export async function gerarPagamentos(d: { pedidoId: number; forma: "A_VISTA" | "ENTRADA_PARCELAS"; entrada: string; parcelas: string; primeiroVencimento: string }): Promise<R> {
  const s = await exigirSessaoAtiva();
  if (!PAGA.has(s.papel)) return { erro: "Seu papel não registra pagamentos." };
  const supabase = await clienteServidor();
  const { data: p } = await supabase.from("pedidos").select("id, total").eq("id", d.pedidoId).maybeSingle();
  if (!p) return { erro: "Pedido não encontrado." };
  const { count } = await supabase.from("pedido_pagamentos").select("id", { count: "exact", head: true }).eq("pedido_id", p.id);
  if (count) return { erro: "Este pedido já tem pagamentos lançados. Apague-os antes de gerar de novo." };
  const total = Number(p.total);
  const hoje = hojeCuiaba();
  if (d.forma === "A_VISTA") {
    const { error } = await supabase.from("pedido_pagamentos").insert({ pedido_id: p.id, tipo: "A_VISTA", valor: total, vencimento: hoje });
    if (error) return { erro: "Não deu para salvar. Tente de novo." };
  } else {
    const entrada = lerQuantidade(d.entrada);
    const n = Number(d.parcelas);
    if (entrada === null) return { erro: "Valor da entrada inválido." };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.primeiroVencimento)) return { erro: "Informe o vencimento da 1ª parcela." };
    let valores: number[];
    try {
      valores = dividirParcelas(total, entrada, n);
    } catch (e) {
      return { erro: (e as Error).message };
    }
    const [a, m, dia] = d.primeiroVencimento.split("-").map(Number);
    const venc = (k: number) => {
      const x = new Date(Date.UTC(a!, m! - 1 + k, 1));
      const ultimo = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
      x.setUTCDate(Math.min(dia!, ultimo));
      return x.toISOString().slice(0, 10);
    };
    const linhas = [
      { pedido_id: p.id, tipo: "ENTRADA", valor: entrada, vencimento: hoje },
      ...valores.map((v, k) => ({ pedido_id: p.id, tipo: "PARCELA", numero: k + 1, valor: v, vencimento: venc(k) })),
    ];
    const { error } = await supabase.from("pedido_pagamentos").insert(linhas);
    if (error) return { erro: "Não foi possível salvar." };
  }
  revalidatePath(`/pedidos/${d.pedidoId}`);
  return {};
}

export async function marcarRecebido(d: { pagamentoId: number; pedidoId: number; recebido: boolean }): Promise<R> {
  const s = await exigirSessaoAtiva();
  if (!PAGA.has(s.papel)) return { erro: "Seu papel não registra pagamentos." };
  const supabase = await clienteServidor();
  const { error } = await supabase
    .from("pedido_pagamentos")
    .update({ recebido_em: d.recebido ? hojeCuiaba() : null })
    .eq("id", d.pagamentoId);
  if (error) return { erro: "Não foi possível salvar." };
  revalidatePath(`/pedidos/${d.pedidoId}`);
  return {};
}

export async function apagarPagamentos(pedidoId: number): Promise<R> {
  const s = await exigirSessaoAtiva();
  if (!PAGA.has(s.papel)) return { erro: "Seu papel não registra pagamentos." };
  const supabase = await clienteServidor();
  const { error } = await supabase.from("pedido_pagamentos").delete().eq("pedido_id", pedidoId).is("recebido_em", null);
  if (error) return { erro: "Não deu para apagar. Tente de novo." };
  revalidatePath(`/pedidos/${pedidoId}`);
  return { ok: "Pagamentos não recebidos apagados." };
}

/* ------------------------------------------------ Produtos do estoque (para a conferência) ------------------------------------------------ */

export async function disponibilidadeProduto(produtoId: string) {
  await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  const { data } = await supabase.from("disponibilidade").select("marca_id, marca, saldo, reservado, disponivel").eq("produto_id", produtoId);
  return (data ?? []).map((d) => ({ marcaId: d.marca_id!, marca: d.marca!, saldo: Number(d.saldo), reservado: Number(d.reservado), disponivel: Number(d.disponivel) }));
}

/* ------------------------------------------------ Avisos ------------------------------------------------ */

export async function marcarAvisosLidos(pedidoId?: number): Promise<void> {
  const s = await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  let q = supabase.from("notificacoes").update({ lida_em: new Date().toISOString() }).eq("usuario_id", s.usuarioId).is("lida_em", null);
  if (pedidoId) q = q.eq("pedido_id", pedidoId);
  await q;
  revalidatePath("/", "layout");
}
