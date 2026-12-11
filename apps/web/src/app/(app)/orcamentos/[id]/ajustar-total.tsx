"use client";

import { useMemo, useState, useTransition } from "react";
import { menorTotalComLucro, previaLucro, type ConfigResultado, type ItemPrevia, type OpcoesPrevia } from "@mt-saneamento/regras";
import { Pencil, RotateCcw } from "lucide-react";
import { useAvisar, useConfirmar } from "@/components/feedback";
import { moeda } from "@/lib/formato";
import { cx } from "@/components/ui";
import { ajustarTotal, voltarTotalOriginal } from "../acoes";

/** Total do topo do orçamento; quem pode editar toca no lápis e digita o total que quer (Victor, 25/11/2026). */
type Previa = { itens: ItemPrevia[]; opcoes: OpcoesPrevia; cfg: ConfigResultado };

const pctBr = (f: number) => `${(f * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

export function TotalEditavel({
  orcamentoId,
  total,
  custo,
  editavel,
  editado,
  previa,
}: {
  orcamentoId: number;
  total: number;
  custo: number;
  editavel: boolean;
  editado: boolean;
  previa: Previa;
}) {
  const [abrindo, setAbrindo] = useState(false);
  const [valor, setValor] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const confirmar = useConfirmar();
  const avisar = useAvisar();
  // Atalhos: menor total que ainda dá o lucro da meta e menor total sem prejuízo (só calcula com o campo aberto).
  const minimos = useMemo(() => {
    if (!abrindo) return null;
    try {
      return {
        meta: menorTotalComLucro(previa.itens, previa.cfg.meta_lucro, previa.opcoes, previa.cfg),
        zero: menorTotalComLucro(previa.itens, 0, previa.opcoes, previa.cfg),
      };
    } catch {
      return null;
    }
  }, [abrindo, previa]);

  if (!abrindo)
    return (
      <>
        <p className="num text-lg font-bold">{moeda(total)}</p>
        {editavel ? (
          <div className="mt-0.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-medium">
            <button
              type="button"
              disabled={ocupado}
              onClick={() => {
                setValor(total.toLocaleString("pt-BR", { minimumFractionDigits: 2 }));
                setErro(null);
                setAbrindo(true);
              }}
              className="flex items-center gap-1 text-marca"
            >
              <Pencil className="size-3" aria-hidden /> Editar total
            </button>
            {editado ? (
              <button
                type="button"
                disabled={ocupado}
                onClick={async () => {
                  const ok = await confirmar({
                    titulo: "Voltar ao total de começo?",
                    texto: "Desfaz o \"Editar total\" e o \"Editar valor\" dos itens: cada item volta ao preço que tinha antes. Itens com multiplicador mudado à mão depois ficam como estão.",
                    botao: "Voltar",
                  });
                  if (!ok) return;
                  iniciar(async () => {
                    const r = await voltarTotalOriginal(orcamentoId);
                    setErro(r.erro ?? null);
                    if (r.ok) avisar(r.ok);
                  });
                }}
                className="flex items-center gap-1 text-texto-suave disabled:opacity-50"
              >
                <RotateCcw className="size-3" aria-hidden /> {ocupado ? "Voltando…" : "Voltar ao começo"}
              </button>
            ) : null}
          </div>
        ) : null}
        {erro ? <p className="text-xs text-perigo">{erro}</p> : null}
      </>
    );

  const lido = (() => {
    let t = valor.replace(/R\$|\s/g, "");
    if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
    const n = Number(t);
    return Number.isFinite(n) && n > 0 ? n : null;
  })();
  const pct = lido ? (lido / total - 1) * 100 : 0;
  const lucro = (() => {
    if (lido === null || lido < custo) return null;
    try {
      // Total com centavos: a prévia já conta os itens sem arredondar, como a ação vai gravar.
      const itensP = Math.round(lido * 100) % 100 !== 0 ? previa.itens.map((i) => ({ ...i, semArredondar: true })) : previa.itens;
      return previaLucro(itensP, lido, previa.opcoes, previa.cfg);
    } catch {
      return null;
    }
  })();
  const preencher = (n: number) => setValor(n.toLocaleString("pt-BR", { minimumFractionDigits: 2 }));

  return (
    <form
      className="space-y-1"
      onSubmit={async (e) => {
        e.preventDefault();
        if (lido === null) return setErro("Digite o total (ex.: 24.000,00).");
        if (lido < custo) return setErro(`Abaixo do custo (${moeda(custo)}).`);
        const ok = await confirmar({
          titulo: `${pct < 0 ? "Baixar" : "Subir"} o total para ${moeda(lido)}?`,
          texto: `Todos os itens ${pct < 0 ? "descem" : "sobem"} ${Math.abs(pct).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% (mesma proporção em cada um). Custo, desconto e impostos ficam como estão.${lucro ? ` Lucro líquido: ${pctBr(lucro.percentual)} (${moeda(lucro.lucro)}).` : ""}`,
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
      {lucro ? (
        <p className={cx("text-xs font-semibold", lucro.situacao === "prejuizo" ? "text-perigo" : lucro.situacao === "abaixo" ? "text-alerta" : "text-ok")}>
          Lucro líquido: {pctBr(lucro.percentual)} ({moeda(lucro.lucro)})
          {lucro.situacao === "prejuizo" ? " — prejuízo" : lucro.situacao === "abaixo" ? ` — abaixo da meta de ${pctBr(previa.cfg.meta_lucro)}` : ""}
        </p>
      ) : null}
      {lucro && lucro.nota > 0 ? (
        // O desconto sai de frete, despesas e lucro (Victor, 25/11/2026): mostra quanto sobrou de cada um.
        <p className="text-[11px] text-texto-suave">
          {["Frete", "Despesas da empresa"].map((r) => {
            const v = lucro.descontos.find((d) => d.rotulo === r)?.valor ?? 0;
            return `${r === "Frete" ? "Frete" : "Despesas"} ${pctBr(v / lucro.nota)}`;
          }).join(" · ")}{" "}
          · Lucro {pctBr(lucro.percentual)}
        </p>
      ) : null}
      {minimos ? (
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px]">
          {minimos.meta !== null ? (
            <button type="button" onClick={() => preencher(minimos.meta!)} className="text-ok underline">
              Mín. com lucro de {pctBr(previa.cfg.meta_lucro)}: {moeda(minimos.meta)}
            </button>
          ) : null}
          {minimos.zero !== null ? (
            <button type="button" onClick={() => preencher(minimos.zero!)} className="text-alerta underline">
              Mín. (zera frete, despesas e lucro): {moeda(minimos.zero)}
            </button>
          ) : null}
        </div>
      ) : null}
      {erro ? <p className="text-xs text-perigo">{erro}</p> : null}
    </form>
  );
}
