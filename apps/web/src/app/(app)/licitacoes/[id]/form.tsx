"use client";

import { useActionState, useState } from "react";
import { Plus, X } from "lucide-react";
import { Aviso, Botao } from "@/components/ui";
import { ANDAMENTOS } from "@/lib/documentos";
import { salvarAcompanhamento } from "../acoes";

interface Item {
  texto: string;
  feito: boolean;
}

/** Andamento + lista de conferência (marca, acrescenta, tira) + anotações. */
export function FormAcompanhamento({ id, andamento, checklist, anotacoes }: { id: number; andamento: string; checklist: Item[]; anotacoes: string }) {
  const [estado, acao, salvando] = useActionState(salvarAcompanhamento, {});
  const [itens, setItens] = useState<Item[]>(checklist);
  const [novo, setNovo] = useState("");
  const feitos = itens.filter((i) => i.feito).length;
  const acrescentar = () => {
    const t = novo.trim();
    if (!t) return;
    setItens([...itens, { texto: t, feito: false }]);
    setNovo("");
  };
  return (
    <form action={acao} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="checklist" value={JSON.stringify(itens)} />
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Andamento</span>
        <select name="andamento" defaultValue={andamento} className="min-h-11 w-full rounded-xl border border-borda-forte bg-superficie px-3 text-base">
          <option value="">—</option>
          {Object.entries(ANDAMENTOS).map(([k, r]) => (
            <option key={k} value={k}>
              {r}
            </option>
          ))}
        </select>
      </label>

      <div>
        <p className="mb-1 text-sm font-medium">
          Lista de conferência <span className="num font-normal text-texto-suave">({feitos}/{itens.length})</span>
        </p>
        <ul className="divide-y divide-borda rounded-xl border border-borda">
          {itens.map((it, k) => (
            <li key={k} className="flex items-start gap-3 px-3 py-2.5">
              <input
                type="checkbox"
                checked={it.feito}
                onChange={(e) => setItens(itens.map((x, j) => (j === k ? { ...x, feito: e.target.checked } : x)))}
                aria-label={it.texto}
                className="mt-0.5 size-5 shrink-0 accent-marca"
              />
              <span className={it.feito ? "flex-1 text-sm text-texto-suave line-through" : "flex-1 text-sm"}>{it.texto}</span>
              <button type="button" onClick={() => setItens(itens.filter((_, j) => j !== k))} aria-label="Tirar da lista" className="text-texto-suave">
                <X className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex gap-2">
          <input
            value={novo}
            onChange={(e) => setNovo(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                acrescentar();
              }
            }}
            placeholder="Acrescentar item (ex.: amostra, visita técnica)"
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-borda-forte bg-superficie px-3 text-base"
          />
          <button type="button" onClick={acrescentar} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-borda px-3 text-sm font-semibold">
            <Plus className="size-4" aria-hidden /> Pôr
          </button>
        </div>
      </div>

      <label className="block">
        <span className="mb-1 block text-sm font-medium">Anotações (preço mínimo, nº do orçamento, o que o pregoeiro pediu…)</span>
        <textarea name="anotacoes" defaultValue={anotacoes} rows={4} className="w-full rounded-xl border border-borda-forte bg-superficie p-3 text-base" />
      </label>
      <Botao type="submit" className="w-full" disabled={salvando}>
        {salvando ? "Salvando…" : "Salvar acompanhamento"}
      </Botao>
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      {estado.ok ? <Aviso tipo="ok">{estado.ok}</Aviso> : null}
    </form>
  );
}
