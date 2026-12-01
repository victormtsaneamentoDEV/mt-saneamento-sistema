"use client";

import { useState, useTransition } from "react";
import { Aviso, Botao } from "@/components/ui";
import { atualizarLista } from "./acoes";

export function BotaoAtualizar() {
  const [msg, setMsg] = useState<{ erro?: string; ok?: string } | null>(null);
  const [ocupado, iniciar] = useTransition();
  return (
    <div className="space-y-2">
      <Botao variante="secundario" disabled={ocupado} onClick={() => iniciar(async () => setMsg(await atualizarLista()))}>
        {ocupado ? "Atualizando…" : "Atualizar lista com os clientes novos"}
      </Botao>
      {msg?.erro ? <Aviso tipo="erro">{msg.erro}</Aviso> : msg?.ok ? <Aviso tipo="ok">{msg.ok}</Aviso> : null}
    </div>
  );
}
