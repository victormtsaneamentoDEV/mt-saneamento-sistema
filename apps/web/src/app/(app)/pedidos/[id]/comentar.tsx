"use client";

import { useState, useTransition } from "react";
import { Botao } from "@/components/ui";
import { comentar } from "../acoes";

export function Comentar({ pedidoId }: { pedidoId: number }) {
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        iniciar(async () => {
          const r = await comentar({ pedidoId, texto });
          setErro(r.erro ?? null);
          if (!r.erro) setTexto("");
        });
      }}
      className="flex gap-2"
    >
      <label className="flex-1">
        <span className="sr-only">Comentário</span>
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Escrever um comentário…"
          maxLength={1000}
          className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-3 text-base outline-none focus:border-marca focus:ring-2 focus:ring-marca/25"
        />
        {erro ? <span className="mt-1 block text-sm text-perigo">{erro}</span> : null}
      </label>
      <Botao type="submit" variante="secundario" disabled={ocupado || !texto.trim()}>
        Enviar
      </Botao>
    </form>
  );
}
