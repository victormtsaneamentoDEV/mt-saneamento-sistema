"use server";

import { revalidatePath } from "next/cache";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

/**
 * Nota fiscal emitida pelo sistema — PERÍODO DE TESTE (Victor, 17/12/2026). Nada vai para a Sefaz:
 * a nota ganha número da série "T" e a DANFE sai com "SEM VALOR FISCAL".
 */
type R = { erro?: string; ok?: string; id?: number };

const msg = (e: { message: string } | null) => (e ? e.message.replace(/^.*?ERROR:\s*/, "") : "");

export async function gerarNotaTeste(pedidoId: number): Promise<R> {
  await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("gerar_nota_teste", { ped: pedidoId });
  if (error) return { erro: msg(error) };
  revalidatePath(`/pedidos/${pedidoId}`);
  return { ok: "Nota de teste gerada. Confira e emita.", id: data };
}

async function pedidoDaNota(notaId: number) {
  const supabase = await clienteServidor();
  const { data } = await supabase.from("notas_fiscais").select("pedido_id").eq("id", notaId).maybeSingle();
  return data?.pedido_id;
}

function revalidar(notaId: number, pedidoId?: number) {
  revalidatePath(`/pedidos/nota/${notaId}`);
  if (pedidoId) revalidatePath(`/pedidos/${pedidoId}`);
}

export async function ajustarNota(notaId: number, d: { natureza: string; condicao: string; informacoes: string; contribuinte: boolean }): Promise<R> {
  await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("ajustar_nota", {
    nf: notaId,
    natureza: d.natureza,
    condicao: d.condicao,
    informacoes: d.informacoes,
    contribuinte: d.contribuinte,
  });
  if (error) return { erro: msg(error) };
  revalidar(notaId);
  return { ok: "Nota salva." };
}

export async function ajustarItemNota(notaId: number, itemId: number, d: { ncm: string; cfop: string; descricao: string }): Promise<R> {
  await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("ajustar_item_nota", { item: itemId, ncm: d.ncm.trim(), cfop: d.cfop.trim(), descricao: d.descricao });
  if (error) return { erro: msg(error) };
  revalidar(notaId);
  return { ok: "Item salvo." };
}

export async function emitirNotaTeste(notaId: number): Promise<R> {
  await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("emitir_nota_teste", { nf: notaId });
  if (error) return { erro: msg(error) };
  revalidar(notaId, await pedidoDaNota(notaId));
  return { ok: `Nota de teste nº ${data} emitida.` };
}

export async function cancelarNotaTeste(notaId: number, motivo: string): Promise<R> {
  await exigirSessaoAtiva();
  const pedidoId = await pedidoDaNota(notaId);
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("cancelar_nota_teste", { nf: notaId, motivo });
  if (error) return { erro: msg(error) };
  revalidar(notaId, pedidoId);
  return { ok: "Pronto." };
}
