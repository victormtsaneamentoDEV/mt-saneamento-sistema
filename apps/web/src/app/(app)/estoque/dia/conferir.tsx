"use client";

import { useActionState } from "react";
import { Aviso, Botao, Campo } from "@/components/ui";
import { conferirDia } from "./acoes";

export function FormConferir({ dia, jaConferido }: { dia: string; jaConferido: boolean }) {
  const [estado, acao, enviando] = useActionState(conferirDia, {});
  return (
    <form action={acao} className="space-y-3">
      <input type="hidden" name="dia" value={dia} />
      <Campo rotulo="Observação (opcional)" name="observacoes" placeholder="ex.: tudo bateu / faltou NF 5445" />
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      <Botao type="submit" className="w-full" disabled={enviando} variante={jaConferido ? "secundario" : "primario"}>
        {enviando ? "Conferindo…" : jaConferido ? "Conferir de novo" : "Conferi tudo — fechar o dia"}
      </Botao>
    </form>
  );
}
