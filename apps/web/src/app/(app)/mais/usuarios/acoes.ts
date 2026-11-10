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
  if (error || !data?.length) return { erro: "Não foi possível salvar. Tente de novo." };
  revalidatePath("/mais/usuarios");
  return { ok: "Salvo." };
}
