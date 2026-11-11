"use client";

import { startTransition, useActionState } from "react";
import { useConfirmar } from "@/components/feedback";
import { Aviso } from "@/components/ui";
import { apagarTabela } from "../acoes";

export function ApagarTabela({ id }: { id: number }) {
  const [estado, acao, enviando] = useActionState(apagarTabela, {});
  const confirmar = useConfirmar();
  return (
    <form
      action={acao}
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const ok = await confirmar({
          titulo: "Apagar esta tabela importada?",
          texto:
            "Use só se ela foi importada por engano. Os preços voltam a ser os da tabela anterior.",
          botao: "Apagar tabela",
          perigo: true,
        });
        if (ok) startTransition(() => acao(fd));
      }}
      className="mt-6"
    >
      <input type="hidden" name="id" value={id} />
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      <button
        type="submit"
        disabled={enviando}
        className="w-full py-3 text-sm font-medium text-perigo"
      >
        Apagar tabela (importada por engano)
      </button>
    </form>
  );
}
