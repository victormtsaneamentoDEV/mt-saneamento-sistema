"use client";

import { useActionState, useState } from "react";
import { Upload } from "lucide-react";
import { Aviso, Botao } from "@/components/ui";
import { importarNotas } from "./acoes";

export function ImportarNotas() {
  const [estado, acao, lendo] = useActionState(importarNotas, {});
  const [qtd, setQtd] = useState(0);
  return (
    <form action={acao} className="space-y-3">
      <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-[10px] border-2 border-dashed border-borda bg-superficie p-4 text-center hover:border-marca">
        <Upload className="size-6 text-marca" aria-hidden />
        <span className="text-sm font-medium">{qtd ? `${qtd} arquivo(s) escolhido(s)` : "Escolher os XMLs das notas de compra"}</span>
        <span className="text-xs text-texto-suave">Pode escolher vários de uma vez.</span>
        <input type="file" name="xml" multiple accept=".xml,text/xml,application/xml" className="sr-only" onChange={(e) => setQtd(e.target.files?.length ?? 0)} />
      </label>
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      <Botao type="submit" className="w-full" disabled={!qtd || lendo}>
        {lendo ? "Lendo as notas…" : "Importar"}
      </Botao>
      {estado.linhas?.length ? (
        <ul className="space-y-1 text-sm">
          {estado.linhas.map((l, i) => (
            <li key={i} className={l.ok ? "text-ok" : "text-perigo"}>
              <span className="font-semibold">{l.arquivo}:</span> {l.texto}
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}
