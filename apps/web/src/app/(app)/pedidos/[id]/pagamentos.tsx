"use client";

import { useState, useTransition } from "react";
import { useAvisar, useConfirmar } from "@/components/feedback";
import { Aviso, Botao, Campo, Cartao, cx } from "@/components/ui";
import { moeda } from "@/lib/formato";
import { apagarPagamentos, gerarPagamentos, marcarRecebido } from "../acoes";

interface Pag {
  id: number;
  tipo: "A_VISTA" | "ENTRADA" | "PARCELA";
  numero: number | null;
  valor: number;
  vencimento: string | null;
  recebidoEm: string | null;
}

const br = (iso: string | null) => (iso ? iso.split("-").reverse().join("/") : "—");

export function Pagamentos({ pedidoId, total, pagamentos, podeEditar }: { pedidoId: number; total: number; pagamentos: Pag[]; podeEditar: boolean }) {
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const confirmar = useConfirmar();
  const avisar = useAvisar();
  const [forma, setForma] = useState<"A_VISTA" | "ENTRADA_PARCELAS">("ENTRADA_PARCELAS");
  const [entrada, setEntrada] = useState("");
  const [parcelas, setParcelas] = useState("3");
  const [venc, setVenc] = useState("");

  const recebido = pagamentos.filter((x) => x.recebidoEm).reduce((a, x) => a + x.valor, 0);
  const rodar = (f: () => Promise<{ erro?: string }>) => {
    setErro(null);
    iniciar(async () => setErro((await f()).erro ?? null));
  };

  if (!pagamentos.length) {
    if (!podeEditar) return <Cartao className="px-4 py-4 text-sm text-texto-suave">Nenhum pagamento lançado.</Cartao>;
    return (
      <Cartao className="space-y-3 p-4">
        <div className="flex gap-2" role="radiogroup" aria-label="Forma de pagamento">
          {(
            [
              ["ENTRADA_PARCELAS", "Entrada + parcelas"],
              ["A_VISTA", "À vista"],
            ] as const
          ).map(([v, r]) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={forma === v}
              onClick={() => setForma(v)}
              className={cx("rounded-full border px-3 py-1.5 text-sm font-medium", forma === v ? "border-marca bg-marca text-sobre-marca" : "border-borda bg-superficie")}
            >
              {r}
            </button>
          ))}
        </div>
        {forma === "ENTRADA_PARCELAS" ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <Campo rotulo="Entrada (R$)" name="entrada" inputMode="decimal" value={entrada} onChange={(e) => setEntrada(e.target.value)} placeholder="0,00" />
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Parcelas</span>
              <select
                value={parcelas}
                onChange={(e) => setParcelas(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-3 text-base"
              >
                {Array.from({ length: 10 }, (_, k) => k + 3).map((n) => (
                  <option key={n} value={n}>
                    {n}x
                  </option>
                ))}
              </select>
            </label>
            <Campo rotulo="1º vencimento" name="vencimento" type="date" value={venc} onChange={(e) => setVenc(e.target.value)} />
          </div>
        ) : (
          <p className="text-sm">Pagamento único de {moeda(total)}.</p>
        )}
        <Botao
          type="button"
          disabled={ocupado}
          onClick={() => rodar(() => gerarPagamentos({ pedidoId, forma, entrada, parcelas, primeiroVencimento: venc }))}
        >
          {ocupado ? "Salvando…" : "Lançar pagamento"}
        </Botao>
        {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
      </Cartao>
    );
  }

  return (
    <Cartao className="divide-y divide-borda">
      {pagamentos.map((x) => (
        <div key={x.id} className="flex items-center gap-3 px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{x.tipo === "A_VISTA" ? "À vista" : x.tipo === "ENTRADA" ? "Entrada" : `Parcela ${x.numero}`}</p>
            <p className="text-xs text-texto-suave">
              Vence {br(x.vencimento)}
              {x.recebidoEm ? ` · recebido ${br(x.recebidoEm)}` : ""}
            </p>
          </div>
          <p className="num text-sm font-semibold">{moeda(x.valor)}</p>
          <label className="flex items-center gap-1 text-xs">
            <input
              type="checkbox"
              className="size-5 accent-[var(--color-marca)]"
              checked={Boolean(x.recebidoEm)}
              disabled={!podeEditar || ocupado}
              onChange={(e) => {
                const recebido = e.target.checked;
                rodar(async () => {
                  const r = await marcarRecebido({ pagamentoId: x.id, pedidoId, recebido });
                  if (!r.erro) avisar(recebido ? `${x.tipo === "PARCELA" ? `Parcela ${x.numero}` : x.tipo === "ENTRADA" ? "Entrada" : "Pagamento"} marcado como recebido` : "Recebimento desmarcado");
                  return r;
                });
              }}
            />
            Recebido
          </label>
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
        <span>
          Recebido <strong className="num">{moeda(recebido)}</strong> de <span className="num">{moeda(total)}</span>
        </span>
        {podeEditar && pagamentos.every((x) => !x.recebidoEm) ? (
          <button
            type="button"
            disabled={ocupado}
            className="text-sm font-medium text-perigo"
            onClick={async () => {
              if (await confirmar({ titulo: "Refazer o pagamento?", texto: "Apaga a entrada e as parcelas lançadas (nenhuma foi recebida ainda) para lançar de novo.", botao: "Apagar e refazer", perigo: true }))
                rodar(() => apagarPagamentos(pedidoId));
            }}
          >
            Refazer pagamento
          </button>
        ) : null}
      </div>
      {erro ? (
        <div className="px-4 py-2">
          <Aviso tipo="erro">{erro}</Aviso>
        </div>
      ) : null}
    </Cartao>
  );
}
