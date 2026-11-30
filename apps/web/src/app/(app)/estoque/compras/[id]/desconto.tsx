"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Aviso, cx } from "@/components/ui";
import { moeda } from "@/lib/formato";
import { mudarDescontoCompra } from "../acoes";

/**
 * Desconto do pedido PAM já gerado (nada recebido): muda a % e recalcula os preços, o Excel e o PDF. Mostra antes o
 * total que vai dar, para conferir com o valor que a PAM mandou (Victor, 19/11/2026).
 */
export function DescontoPedido({ compraId, desconto, total, cheio }: { compraId: number; desconto: number; total: number; cheio: number }) {
  const router = useRouter();
  const atual = Math.round(desconto * 10000) / 100;
  const [txt, setTxt] = useState(String(atual).replace(".", ","));
  const [msg, setMsg] = useState<{ erro?: string; ok?: string }>({});
  const [salvando, iniciar] = useTransition();
  const pct = Number(txt.replace(",", ".").trim());
  const ok = txt.trim() !== "" && Number.isFinite(pct) && pct >= 0 && pct < 50;
  // Prévia pelo valor cheio da tabela (os itens podem ter desconto próprio).
  const previa = ok ? cheio * (1 - pct / 100) : null;
  const mudou = ok && Math.abs(pct - atual) > 1e-9;
  return (
    <div className="mb-4 rounded-[10px] border border-borda bg-superficie p-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Desconto do pedido todo (%)</span>
          <input
            aria-label="Desconto PAM (%)"
            value={txt}
            inputMode="decimal"
            onChange={(e) => {
              setTxt(e.target.value);
              setMsg({});
            }}
            className={cx("num min-h-11 w-24 rounded-xl border bg-superficie px-2 text-right", ok ? "border-borda" : "border-perigo")}
          />
        </label>
        <div className="num text-sm">
          <p className="text-texto-suave">Agora: {moeda(total)} ({String(atual).replace(".", ",")}%)</p>
          <p className="font-semibold">Com {ok ? `${String(pct).replace(".", ",")}%` : "—"}: {previa === null ? "—" : moeda(previa)}</p>
        </div>
        <button
          type="button"
          disabled={!mudou || salvando}
          onClick={() =>
            iniciar(async () => {
              const r = await mudarDescontoCompra(compraId, txt);
              setMsg(r);
              if (r.ok) router.refresh();
            })
          }
          className="min-h-11 rounded-xl bg-marca px-3 text-sm font-semibold text-sobre-marca disabled:opacity-50"
        >
          {salvando ? "Aplicando…" : "Aplicar desconto"}
        </button>
      </div>
      <p className="mt-1.5 text-xs text-texto-suave">Vale para todos os itens (tira o desconto próprio de cada um). Para um item só, use o campo no item. O Excel e o PDF seguem os descontos aplicados.</p>
      {msg.erro ? <Aviso tipo="erro">{msg.erro}</Aviso> : null}
      {msg.ok ? <Aviso tipo="ok">{msg.ok}</Aviso> : null}
    </div>
  );
}
