"use server";

import { revalidatePath } from "next/cache";
import { ehAdmin, ehPapel } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export interface ResultadoUsuario {
  erro?: string;
  ok?: string;
}

/** Libera/bloqueia e define o papel. O banco também confere (só Admin consegue alterar perfis). */
export async function salvarUsuario(_: ResultadoUsuario, form: FormData): Promise<ResultadoUsuario> {
  const s = await exigirSessaoAtiva();
  if (!ehAdmin(s.papel)) return { erro: "Só o Admin altera usuários." };

  const id = String(form.get("id") ?? "");
  const papel = form.get("papel");
  const ativo = form.get("ativo") === "on";
  if (!id || !ehPapel(papel)) return { erro: "Dados inválidos." };
  if (id === s.usuarioId && (!ativo || papel !== "admin")) {
    return { erro: "Você não pode tirar o seu próprio acesso de Admin." };
  }

  const numeroInicial = Number(form.get("numero_inicial") ?? 0);
  if (!Number.isInteger(numeroInicial) || numeroInicial < 0) return { erro: "Número inicial da proposta inválido." };
  const supabase = await clienteServidor();
  const { data, error } = await supabase
    .from("perfis")
    .update({ papel, ativo, proposta_numero_inicial: numeroInicial })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) return { erro: "Não deu para salvar. Tente de novo." };
  revalidatePath("/mais/usuarios");
  return { ok: "Salvo." };
}

/** Cadastro só por convite (migração 92): só e-mail convidado consegue criar conta. */
export async function convidarUsuario(_: ResultadoUsuario, form: FormData): Promise<ResultadoUsuario> {
  const s = await exigirSessaoAtiva();
  if (!ehAdmin(s.papel)) return { erro: "Só o Admin convida." };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erro: "E-mail inválido." };
  const supabase = await clienteServidor();
  const { data: ja } = await supabase.from("perfis").select("id").eq("email", email).maybeSingle();
  if (ja) return { erro: "Este e-mail já tem cadastro." };
  await supabase.from("convites").delete().eq("email", email);
  const { error } = await supabase.from("convites").insert({ email });
  if (error) return { erro: "Não deu para convidar. Tente de novo." };
  revalidatePath("/mais/usuarios");
  return { ok: `Convite liberado para ${email}. Peça para criar o cadastro no sistema com esse e-mail.` };
}

export async function cancelarConvite(form: FormData): Promise<void> {
  const s = await exigirSessaoAtiva();
  if (!ehAdmin(s.papel)) return;
  const supabase = await clienteServidor();
  await supabase.from("convites").delete().eq("email", String(form.get("email") ?? "")).is("usado_em", null);
  revalidatePath("/mais/usuarios");
}
