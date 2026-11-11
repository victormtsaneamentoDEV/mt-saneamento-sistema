"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Aviso, Botao, Campo } from "@/components/ui";
import { entrar } from "../acoes";

export function FormEntrar({ voltar, erroLink }: { voltar: string; erroLink?: string }) {
  const [estado, acao, enviando] = useActionState(entrar, {});
  return (
    <form action={acao} className="space-y-4">
      {erroLink && !estado.erro ? <Aviso tipo="erro">{erroLink}</Aviso> : null}
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      <input type="hidden" name="voltar" value={voltar} />
      <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" inputMode="email" required defaultValue={estado.valores?.email} />
      <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" required />
      <Botao type="submit" className="w-full" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </Botao>
      <p className="text-center text-sm text-texto-suave">
        Primeiro acesso?{" "}
        <Link href="/cadastro" className="font-semibold text-marca underline-offset-2 hover:underline">
          Criar cadastro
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
