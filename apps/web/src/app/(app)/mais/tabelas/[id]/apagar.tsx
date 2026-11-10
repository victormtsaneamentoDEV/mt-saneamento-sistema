"use client";

import { useActionState } from "react";
import { Aviso } from "@/components/ui";
import { apagarTabela } from "../acoes";

export function ApagarTabela({ id }: { id: number }) {
  const [estado, acao, enviando] = useActionState(apagarTabela, {});
  return (
    <form
      action={acao}
      onSubmit={(e) => {
        if (!confirm("Apagar esta tabela importada? Use só se ela foi importada por engano.")) e.preventDefault();
      }}
      className="mt-6"
    >
      <input type="hidden" name="id" value={id} />
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      <button type="submit" disabled={enviando} className="w-full py-3 text-sm font-medium text-perigo">
        Apagar tabela (importada por engano)
      </button>
    </form>
  );
}
