"use server";

import { revalidatePath } from "next/cache";
import { enviarPushesPendentes } from "@/lib/push";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function acaoFabrica(d: { item: number; acao: "COMECAR" | "PRONTO" | "DESFAZER"; tubo?: string; marca?: number; metros?: number }): Promise<{ erro?: string }> {
  await exigirSessaoAtiva();
  const sb = await clienteServidor();
  const { error } = await sb.rpc("fabrica_item", { item: d.item, acao: d.acao, tubo: d.tubo, marca: d.marca, metros: d.metros });
  if (error) return { erro: error.message.replace(/^.*?ERROR:\s*/i, "") };
  await enviarPushesPendentes();
  revalidatePath("/fabrica");
  return {};
}
