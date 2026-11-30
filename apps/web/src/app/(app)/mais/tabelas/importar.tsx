"use client";

import { useActionState, useState } from "react";
import { Upload } from "lucide-react";
import { Aviso, Botao } from "@/components/ui";
import { importarTabela } from "./acoes";

export function FormImportar() {
  const [estado, acao, enviando] = useActionState(importarTabela, {});
  const [nome, setNome] = useState("");
  return (
    <form action={acao} className="space-y-3">
      <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-[10px] border-2 border-dashed border-borda bg-superficie p-4 text-center hover:border-marca">
        <Upload className="size-6 text-marca" aria-hidden />
        <span className="text-sm font-medium">
          {nome || "Escolher o arquivo da PAM (.xlsx)"}
        </span>
        <span className="text-xs text-texto-suave">
          Ex.: TP GOMES ARAÚJO E CIA … CIF-MT 001-002.xlsx
        </span>
        <input
          type="file"
          name="arquivo"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          onChange={(e) => setNome(e.target.files?.[0]?.name ?? "")}
        />
      </label>
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      <Botao type="submit" className="w-full" disabled={!nome || enviando}>
        {enviando ? "Lendo e gravando… (até 1 minuto)" : "Importar tabela"}
      </Botao>
      <p className="text-center text-xs text-texto-suave">
        O sistema descobre sozinho se é CIF ou FOB e a data de emissão. A mesma
        tabela não entra duas vezes.
      </p>
    </form>
  );
}
