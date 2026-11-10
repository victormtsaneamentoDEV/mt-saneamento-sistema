import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { clienteServidor } from "./supabase/servidor";
import type { Papel } from "./papeis";

export interface Sessao {
  usuarioId: string;
  email: string | null;
  nome: string;
  papel: Papel;
  ativo: boolean;
}

/** Usuário logado + perfil (uma consulta por requisição). */
export const obterSessao = cache(async (): Promise<Sessao | null> => {
  const supabase = await clienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: perfil } = await supabase.from("perfis").select("nome, papel, ativo").eq("id", user.id).maybeSingle();
  return {
    usuarioId: user.id,
    email: user.email ?? null,
    nome: perfil?.nome ?? user.email ?? "Usuário",
    papel: perfil?.papel ?? "leitura",
    ativo: perfil?.ativo ?? false,
  };
});

/** Para as telas internas: exige login e cadastro liberado. */
export async function exigirSessaoAtiva(): Promise<Sessao> {
  const s = await obterSessao();
  if (!s) redirect("/entrar");
  if (!s.ativo) redirect("/aguardando");
  return s;
}
