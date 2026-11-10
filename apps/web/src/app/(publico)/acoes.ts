"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { clienteServidor } from "@/lib/supabase/servidor";
import { validarCadastro, traduzirErroAuth, type EstadoForm } from "@/lib/validacao";

export async function entrar(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const senha = String(form.get("senha") ?? "");
  const voltar = String(form.get("voltar") ?? "/");
  if (!email || !senha) return { erro: "Informe e-mail e senha." };

  const supabase = await clienteServidor();
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) return { erro: traduzirErroAuth(error.message), valores: { email } };
  redirect(voltar.startsWith("/") && !voltar.startsWith("//") ? voltar : "/");
}

export async function cadastrar(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const dados = {
    nome: String(form.get("nome") ?? ""),
    celular: String(form.get("celular") ?? ""),
    email: String(form.get("email") ?? ""),
    senha: String(form.get("senha") ?? ""),
  };
  const v = validarCadastro(dados);
  if (!v.ok) return { erros: v.erros, valores: { nome: dados.nome, celular: dados.celular, email: dados.email } };

  const origem = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const supabase = await clienteServidor();
  const { data, error } = await supabase.auth.signUp({
    email: v.dados.email,
    password: v.dados.senha,
    options: {
      data: { nome: v.dados.nome, celular: v.dados.celular },
      emailRedirectTo: `${origem}/auth/callback`,
    },
  });
  if (error) return { erro: traduzirErroAuth(error.message), valores: { nome: dados.nome, celular: dados.celular, email: dados.email } };
  if (!data.session) {
    return { sucesso: `Quase lá! Enviamos um link de confirmação para ${v.dados.email}. Abra o e-mail e toque no link.` };
  }
  redirect("/aguardando");
}

export async function sair() {
  const supabase = await clienteServidor();
  await supabase.auth.signOut();
  redirect("/entrar");
}
