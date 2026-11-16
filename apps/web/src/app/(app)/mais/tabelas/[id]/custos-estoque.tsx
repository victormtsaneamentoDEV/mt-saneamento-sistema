"use client";

import { startTransition, useActionState } from "react";
import { useConfirmar } from "@/components/feedback";
import { Aviso, Botao } from "@/components/ui";
import { plural } from "@/lib/plural";
import { aplicarCustosTabela } from "../acoes";

/** Botão "Atualizar custos do estoque" (Admin), com confirmação. */
export function AtualizarCustos({ id, total }: { id: number; total: number }) {
  const [estado, acao, enviando] = useActionState(aplicarCustosTabela, {});
  const confirmar = useConfirmar();
  if (estado.ok) return <Aviso tipo="ok">{estado.ok}</Aviso>;
  return (
    <form
      action={acao}
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const ok = await confirmar({
          titulo: "Atualizar o custo do estoque?",
          texto: `${plural(total, "produto passa", "produtos passam")} a ter o custo desta tabela. O custo antigo fica no histórico. Orçamentos já feitos não mudam.`,
          botao: "Atualizar custos",
        });
        if (ok) startTransition(() => acao(fd));
      }}
      className="space-y-2"
    >
      <input type="hidden" name="id" value={id} />
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      <Botao type="submit" className="w-full" disabled={enviando}>
        {enviando ? "Atualizando…" : `Atualizar custo de ${plural(total, "produto", "produtos")}`}
      </Botao>
    </form>
  );
}
