"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useAvisar, useConfirmar } from "@/components/feedback";
import { Aviso, cx } from "@/components/ui";
import { cancelarCompra, confirmarCompra, mudarDescontoItem } from "../acoes";

const pctBr = (f: number) => (Math.round(f * 1e6) / 1e4).toLocaleString("pt-BR", { maximumFractionDigits: 4 });

/** Rascunho do pedido de compra: confirmar (vira "a caminho" com número) ou descartar (Victor, 26/11/2026). */
export function ConfirmarRascunho({ compraId }: { compraId: number }) {
  const router = useRouter();
  const confirmar = useConfirmar();
  const avisar = useAvisar();
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  return (
    <div className="mb-4 rounded-[10px] border border-marca/40 bg-marca-suave p-3">
      <p className="text-sm font-semibold text-marca">Rascunho — ainda não foi pedido</p>
      <p className="mt-0.5 text-xs text-texto-suave">
        Confira itens, quantidades e descontos (do pedido todo ou de cada item). Ao gerar o PDF/Excel o número do pedido já fica reservado; ao confirmar, passa a aparecer como “a caminho” no estoque.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={ocupado}
          onClick={async () => {
            if (!(await confirmar({ titulo: "Confirmar este pedido?", texto: "Ele ganha o número do pedido e passa a contar como a caminho.", botao: "Confirmar pedido" }))) return;
            iniciar(async () => {
              const r = await confirmarCompra(compraId);
              setErro(r.erro ?? null);
              if (r.ok) {
                avisar(r.ok);
                router.refresh();
              }
            });
          }}
          className="min-h-11 rounded-xl bg-marca px-4 text-sm font-semibold text-sobre-marca disabled:opacity-50"
        >
          {ocupado ? "Aguarde…" : "Confirmar pedido"}
        </button>
        <button
          type="button"
          disabled={ocupado}
          onClick={async () => {
            if (!(await confirmar({ titulo: "Descartar este rascunho?", texto: "O rascunho fica como cancelado.", botao: "Descartar", perigo: true }))) return;
            iniciar(async () => {
              const r = await cancelarCompra(compraId);
              setErro(r.erro ?? null);
              if (r.ok) {
                avisar("Rascunho descartado.");
                router.refresh();
              }
            });
          }}
          className="min-h-11 rounded-xl border border-borda bg-superficie px-4 text-sm font-medium text-perigo disabled:opacity-50"
        >
          Descartar
        </button>
      </div>
      {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
    </div>
  );
}

/** Desconto de um item do pedido (vazio = o do pedido). */
export function DescontoItem({ itemId, compraId, proprio, doPedido }: { itemId: number; compraId: number; proprio: number | null; doPedido: number }) {
  const router = useRouter();
  const inicial = proprio === null ? "" : pctBr(proprio);
  const [txt, setTxt] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-texto-suave">Desconto do item:</span>
      <input
        aria-label="Desconto do item (%)"
        value={txt}
        placeholder={`${pctBr(doPedido)} (do pedido)`}
        inputMode="decimal"
        onChange={(e) => setTxt(e.target.value)}
        className={cx("num min-h-8 w-32 rounded-lg border bg-superficie px-2 text-right", erro ? "border-perigo" : "border-borda")}
      />
      <span>%</span>
      <button
        type="button"
        disabled={ocupado || txt.trim() === inicial}
        onClick={() =>
          iniciar(async () => {
            const r = await mudarDescontoItem(itemId, compraId, txt);
            setErro(r.erro ?? null);
            if (r.ok) router.refresh();
          })
        }
        className="min-h-8 rounded-lg border border-borda bg-superficie px-2 font-medium disabled:opacity-40"
      >
        {ocupado ? "…" : "Aplicar"}
      </button>
      {erro ? <span className="text-perigo">{erro}</span> : null}
    </div>
  );
}
