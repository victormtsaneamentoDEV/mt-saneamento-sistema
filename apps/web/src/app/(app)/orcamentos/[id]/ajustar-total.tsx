"use client";

import { useState, useTransition } from "react";
import { Pencil } from "lucide-react";
import { useAvisar, useConfirmar } from "@/components/feedback";
import { moeda } from "@/lib/formato";
import { ajustarTotal } from "../acoes";

/** Total do topo do orçamento; quem pode editar toca no lápis e digita o total que quer (Victor, 25/11/2026). */
export function TotalEditavel({ orcamentoId, total, custo, editavel }: { orcamentoId: number; total: number; custo: number; editavel: boolean }) {
  const [abrindo, setAbrindo] = useState(false);
  const [valor, setValor] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const confirmar = useConfirmar();
  const avisar = useAvisar();

  if (!abrindo)
    return (
      <>
        <p className="num text-lg font-bold">{moeda(total)}</p>
        {editavel ? (
          <button
            type="button"
            onClick={() => {
              setValor(total.toLocaleString("pt-BR", { minimumFractionDigits: 2 }));
              setErro(null);
              setAbrindo(true);
            }}
            className="mx-auto mt-0.5 flex items-center gap-1 text-xs font-medium text-marca"
          >
            <Pencil className="size-3" aria-hidden /> Editar total
          </button>
        ) : null}
      </>
    );

  const lido = (() => {
    let t = valor.replace(/R\$|\s/g, "");
    if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
    const n = Number(t);
    return Number.isFinite(n) && n > 0 ? n : null;
  })();
  const pct = lido ? (lido / total - 1) * 100 : 0;

  return (
    <form
      className="space-y-1"
      onSubmit={async (e) => {
        e.preventDefault();
        if (lido === null) return setErro("Digite o total (ex.: 24.000,00).");
        if (lido < custo) return setErro(`Abaixo do custo (${moeda(custo)}).`);
        const ok = await confirmar({
          titulo: `${pct < 0 ? "Baixar" : "Subir"} o total para ${moeda(lido)}?`,
          texto: `Todos os itens ${pct < 0 ? "descem" : "sobem"} ${Math.abs(pct).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% (mesma proporção em cada um). Custo, desconto e impostos ficam como estão; o lucro aparece no quadro "Resultado líquido".`,
          botao: "Aplicar",
        });
        if (!ok) return;
        iniciar(async () => {
          const r = await ajustarTotal(orcamentoId, valor);
          setErro(r.erro ?? null);
          if (r.ok) {
            avisar(r.ok);
            setAbrindo(false);
          }
        });
      }}
    >
      <input
        autoFocus
        aria-label="Novo total com IPI"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        inputMode="decimal"
        className="num min-h-9 w-full rounded-lg border border-borda-forte bg-superficie px-2 text-center text-base font-bold"
      />
      {lido && Math.abs(pct) >= 0.05 ? (
        <p className={pct < 0 ? "text-xs text-alerta" : "text-xs text-ok"}>
          {pct > 0 ? "+" : ""}
          {pct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% em todos os itens
        </p>
      ) : null}
      <div className="flex justify-center gap-2 text-xs">
        <button type="submit" disabled={ocupado} className="rounded-lg bg-marca px-3 py-1.5 font-semibold text-white disabled:opacity-50">
          {ocupado ? "Aplicando…" : "Aplicar"}
        </button>
        <button type="button" disabled={ocupado} onClick={() => setAbrindo(false)} className="rounded-lg border border-borda px-3 py-1.5 font-medium">
          Cancelar
        </button>
      </div>
      {erro ? <p className="text-xs text-perigo">{erro}</p> : null}
    </form>
  );
}
