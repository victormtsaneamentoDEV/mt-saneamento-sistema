"use client";

import { useActionState, useState } from "react";
import { Upload } from "lucide-react";
import { Aviso, Botao } from "@/components/ui";
import { importarItensPlanilha } from "../acoes";
import { plural } from "@/lib/plural";

/** Importa uma lista de itens (xlsx/csv) para o orçamento. */
export function ImportarPlanilha({ orcamentoId }: { orcamentoId: number }) {
  const [estado, acao, enviando] = useActionState(importarItensPlanilha, {});
  const [nome, setNome] = useState("");
  return (
    <form action={acao} className="space-y-3">
      <input type="hidden" name="orcamento_id" value={orcamentoId} />
      <label className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-borda bg-superficie p-3 text-center hover:border-marca">
        <Upload className="size-5 text-marca" aria-hidden />
        <span className="text-sm font-medium">{nome || "Escolher planilha (.xlsx ou .csv)"}</span>
        <input type="file" name="arquivo" accept=".xlsx,.csv" className="sr-only" onChange={(e) => setNome(e.target.files?.[0]?.name ?? "")} />
      </label>
      <p className="text-xs text-texto-suave">
        Colunas: <strong>DESCRIÇÃO</strong> e <strong>QTD</strong> (obrigatórias); <strong>UN</strong>, <strong>CUSTO</strong> (com IPI), <strong>CÓDIGO</strong>, <strong>IPI</strong>,{" "}
        <strong>APLICAÇÃO</strong> (opcionais). Item com código ou descrição igual à tabela PAM/Angolini usa o custo da tabela; os outros usam o CUSTO da planilha.
      </p>
      <Botao type="submit" className="w-full" disabled={!nome || enviando}>
        {enviando ? "Importando…" : "Importar itens"}
      </Botao>
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      {estado.adicionados !== undefined ? (
        <Aviso tipo="ok">
          {plural(estado.adicionados, "item entrou", "itens entraram")} no orçamento{estado.daTabela ? `, ${estado.daTabela} com custo da tabela` : ""}.
        </Aviso>
      ) : null}
      {estado.rejeitadas?.length ? (
        <div className="rounded-xl bg-perigo-fundo p-3 text-sm text-perigo">
          <p className="mb-1 font-semibold">{estado.rejeitadas.length === 1 ? "1 linha ficou de fora:" : `${estado.rejeitadas.length} linhas ficaram de fora:`}</p>
          <ul className="list-disc space-y-0.5 pl-5">
            {estado.rejeitadas.slice(0, 20).map((r) => (
              <li key={r.linha}>
                linha {r.linha}: {r.motivo}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </form>
  );
}
