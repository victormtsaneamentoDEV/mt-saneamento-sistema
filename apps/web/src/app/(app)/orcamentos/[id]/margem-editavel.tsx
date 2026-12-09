"use client";

import { useState, useTransition } from "react";
import { Pencil } from "lucide-react";
import { useAvisar, useConfirmar } from "@/components/feedback";
import { mudarMargem } from "../acoes";

/**
 * Margem sobre o custo no card do Resultado, com o lápis para mudar a % (Victor, 09/12/2026).
 * `margemCusto` = fator do orçamento (1,60 = 60%), null = conta/grupo.
 */
export function MargemEditavel({
  orcamentoId,
  margemTotal,
  margemCusto,
  editavel,
  editado,
}: {
  orcamentoId: number;
  margemTotal: number | null;
  margemCusto: number | null;
  editavel: boolean;
  editado: boolean;
}) {
  const inicial = margemCusto === null ? "" : String(Math.round((margemCusto - 1) * 10000) / 100).replace(".", ",");
  const [aberto, setAberto] = useState(false);
  const [valor, setValor] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const confirmar = useConfirmar();
  const avisar = useAvisar();

  const aplicar = async () => {
    if (editado && !(await confirmar({ titulo: "Mudar a margem?", texto: "Os valores editados à mão (Editar total / valor do item) serão refeitos pela nova margem.", botao: "Mudar" }))) return;
    iniciar(async () => {
      const r = await mudarMargem(orcamentoId, valor);
      if (r.erro) setErro(r.erro);
      else {
        setErro(null);
        setAberto(false);
        avisar(r.ok ?? "Margem aplicada.");
      }
    });
  };

  return (
    <div>
      <p className="text-[13px] text-texto-suave">Margem sobre o custo</p>
      <div className="flex items-center gap-2">
        <p className="num text-xl font-bold">
          {margemTotal === null ? "—" : `${margemTotal.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`}
        </p>
        {editavel && !aberto ? (
          <button
            type="button"
            onClick={() => setAberto(true)}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-borda px-2 text-xs font-semibold text-marca"
          >
            <Pencil className="size-3.5" aria-hidden /> Alterar
          </button>
        ) : null}
      </div>
      {aberto ? (
        <div className="mt-2 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              aria-label="Margem sobre o custo (%)"
              inputMode="decimal"
              autoFocus
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && aplicar()}
              placeholder="ex.: 60"
              className="num min-h-10 w-24 rounded-lg border border-borda bg-superficie px-2 text-right font-semibold"
            />
            <span className="text-sm">%</span>
            <button type="button" disabled={ocupado} onClick={aplicar} className="min-h-10 rounded-lg bg-marca px-3 text-sm font-semibold text-white disabled:opacity-60">
              {ocupado ? "Aplicando…" : "Aplicar"}
            </button>
            <button type="button" onClick={() => { setAberto(false); setValor(inicial); setErro(null); }} className="min-h-10 px-2 text-sm text-texto-suave">
              Cancelar
            </button>
          </div>
          <p className="text-xs text-texto-suave">Preço de cada item = custo + essa %. Vazio = pela conta (lucro de 10%).</p>
          {erro ? <p className="text-xs font-semibold text-perigo">{erro}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
