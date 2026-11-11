"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Aviso, Botao, Campo } from "@/components/ui";
import { cadastrar } from "../acoes";

export function FormCadastro() {
  const [estado, acao, enviando] = useActionState(cadastrar, {});
  if (estado.sucesso) {
    return (
      <div className="space-y-4">
        <Aviso tipo="ok">{estado.sucesso}</Aviso>
        <Link href="/entrar" className="block text-center text-sm font-semibold text-marca">
          Voltar para Entrar
        </Link>
      </div>
    );
  }
  const v = estado.valores ?? {};
  const e = estado.erros ?? {};
  return (
    <form action={acao} className="space-y-4" noValidate>
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      <Campo rotulo="Nome" name="nome" autoComplete="name" required defaultValue={v.nome} erro={e.nome} />
      <Campo rotulo="Celular (WhatsApp)" name="celular" type="tel" inputMode="tel" autoComplete="tel" placeholder="(65) 99999-0000" required defaultValue={v.celular} erro={e.celular} />
      <Campo rotulo="E-mail" name="email" type="email" inputMode="email" autoComplete="email" required defaultValue={v.email} erro={e.email} />
      <Campo rotulo="Senha" name="senha" type="password" autoComplete="new-password" required erro={e.senha} ajuda="Mínimo de 8 caracteres." />
      <Botao type="submit" className="w-full" disabled={enviando}>
        {enviando ? "Enviando…" : "Criar cadastro"}
      </Botao>
      <p className="text-center text-sm text-texto-suave">
        Já tem cadastro?{" "}
        <Link href="/entrar" className="font-semibold text-marca underline-offset-2 hover:underline">
          Entrar
        </Link>
      </p>
      <p className="text-center text-xs text-texto-suave">
        <Link href="/privacidade" className="underline underline-offset-2 hover:text-texto">
          Como tratamos seus dados (privacidade)
        </Link>
      </p>
    </form>
  );
}
