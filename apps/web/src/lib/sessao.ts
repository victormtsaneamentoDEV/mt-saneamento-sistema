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
  /** Avisos não lidos (selo do menu). */
  avisos: number;
}

/**
 * Usuário logado + perfil + avisos (uma ida ao banco por requisição).
 * O login é conferido pela assinatura do token (chave ES256 do projeto), sem consultar o Supabase Auth.
 */
export const obterSessao = cache(async (): Promise<Sessao | null> => {
  const supabase = await clienteServidor();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const { data: linhas } = await supabase.rpc("minha_sessao");
  const perfil = linhas?.[0];
  const email = typeof claims.email === "string" ? claims.email : null;
  return {
    usuarioId: claims.sub,
    email,
    nome: perfil?.nome ?? email ?? "Usuário",
    papel: perfil?.papel ?? "leitura",
    ativo: perfil?.ativo ?? false,
    avisos: perfil?.avisos ?? 0,
  };
});

/** Para as telas internas: exige login e cadastro liberado. */
export async function exigirSessaoAtiva(): Promise<Sessao> {
  const s = await obterSessao();
  if (!s) redirect("/entrar");
  if (!s.ativo) redirect("/aguardando");
  return s;
}
