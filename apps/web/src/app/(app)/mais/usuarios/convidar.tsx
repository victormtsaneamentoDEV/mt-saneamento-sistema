"use client";

import { useActionState } from "react";
import { Botao } from "@/components/ui";
import { convidarUsuario } from "./acoes";

export function FormConvite() {
  const [estado, acao, enviando] = useActionState(convidarUsuario, {});
  return (
    <form action={acao} className="flex flex-wrap items-end gap-2 p-3">
      <label className="min-w-0 flex-1 text-sm">
        <span className="mb-1 block font-semibold">Convidar pelo e-mail</span>
        <input name="email" type="email" required placeholder="nome@empresa.com.br"
          className="w-full rounded-[10px] border border-borda bg-fundo px-3 py-2" />
      </label>
      <Botao type="submit" disabled={enviando}>{enviando ? "Liberando…" : "Convidar"}</Botao>
      {estado.erro ? <p className="w-full text-sm text-red-600">{estado.erro}</p> : null}
      {estado.ok ? <p className="w-full text-sm text-green-700">{estado.ok}</p> : null}
    </form>
  );
}
