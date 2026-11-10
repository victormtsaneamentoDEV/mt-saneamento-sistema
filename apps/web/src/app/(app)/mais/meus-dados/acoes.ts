"use server";

import { revalidatePath } from "next/cache";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function salvarMeusDados(_: { erro?: string; ok?: string }, form: FormData): Promise<{ erro?: string; ok?: string }> {
  await exigirSessaoAtiva();
  const nome = String(form.get("nome") ?? "").trim();
  const celular = String(form.get("celular") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const modelo = String(form.get("modelo") ?? "MT_COMPLETO");
  if (!nome) return { erro: "Informe o nome que sai na proposta." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erro: "E-mail inválido." };
  if (!["MT_COMPLETO", "MT_SIMPLES"].includes(modelo)) return { erro: "Modelo inválido." };
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("salvar_meus_dados_proposta", { nome, celular, email, modelo });
  if (error) return { erro: /Só quem vende/.test(error.message) ? "Só quem vende tem dados de proposta." : "Não foi possível salvar." };
  revalidatePath("/mais/meus-dados");
  return { ok: "Salvo. As próximas propostas (e o PDF das atuais) saem com estes dados." };
}
