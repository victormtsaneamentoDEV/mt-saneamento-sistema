"use client";

import { useEffect, useState, useTransition } from "react";
import { DNS_ANGOLINI, DNS_FABRICADO, NOME_EXTREMIDADES, temPn, type Extremidades, type PN } from "@mt-saneamento/regras";
import { Aviso, Botao, cx } from "@/components/ui";
import { moeda } from "@/lib/formato";
import { adicionarTuboFabricado, previaTuboFabricado, type PreviaTubo } from "../acoes";

const sel = "min-h-11 w-full rounded-xl border border-borda bg-superficie px-2";

/** Calculadora de tubo fabricado (mesma regra da aba "Consulta" da planilha), com prévia do custo e do preço. */
export function TuboFabricado({ orcamentoId }: { orcamentoId: number }) {
  const [c, setC] = useState({
    aplicacao: "ÁGUA" as "ÁGUA" | "ESGOTO",
    dn: 100,
    pn: 10 as PN,
    extremidades: "FLANGE_FLANGE" as Extremidades,
    aba: false,
    comprimento: "1000",
    quantidade: "1",
  });
  const [previa, setPrevia] = useState<PreviaTubo>({});
  const [msg, setMsg] = useState<{ erro?: string; ok?: string }>({});
  const [ocupado, iniciar] = useTransition();

  // Acima de DN 700 o tubo é da Angolini (por metro): só flange-flange ou flange-ponta, PN10 e sem aba.
  const angolini = (DNS_ANGOLINI as readonly number[]).includes(c.dn);
  const extremidadesPossiveis = (Object.keys(NOME_EXTREMIDADES) as Extremidades[]).filter(
    (x) => !angolini || x === "FLANGE_FLANGE" || x === "FLANGE_PONTA",
  );
  const mudarDn = (dn: number) => {
    const ang = (DNS_ANGOLINI as readonly number[]).includes(dn);
    setC({
      ...c,
      dn,
      ...(ang
        ? { pn: 10 as PN, aba: false, extremidades: c.extremidades === "FLANGE_PONTA" ? "FLANGE_PONTA" : ("FLANGE_FLANGE" as Extremidades) }
        : {}),
    });
  };

  const pedido = {
    orcamentoId,
    dn: c.dn,
    pn: c.pn,
    extremidades: c.extremidades,
    aba: c.aba,
    aplicacao: c.aplicacao,
    comprimentoMm: Number(c.comprimento.replace(/\D/g, "")),
  };

  useEffect(() => {
    const t = setTimeout(() => iniciar(async () => setPrevia(await previaTuboFabricado(pedido))), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.dn, c.pn, c.extremidades, c.aba, c.aplicacao, c.comprimento]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <label className="block text-sm font-medium">
          Aplicação
          <select className={sel} value={c.aplicacao} onChange={(e) => setC({ ...c, aplicacao: e.target.value as "ÁGUA" | "ESGOTO" })}>
            <option value="ÁGUA">Água (TK9)</option>
            <option value="ESGOTO">Esgoto (TUBINTK9)</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          DN
          <select className={sel} value={c.dn} onChange={(e) => mudarDn(Number(e.target.value))}>
            {DNS_FABRICADO.map((d) => (
              <option key={d} value={d}>
                DN {d}
              </option>
            ))}
            {DNS_ANGOLINI.map((d) => (
              <option key={d} value={d}>
                DN {d} (Angolini)
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Extremidades
          <select className={sel} value={c.extremidades} onChange={(e) => setC({ ...c, extremidades: e.target.value as Extremidades })}>
            {extremidadesPossiveis.map((x) => (
              <option key={x} value={x}>
                {NOME_EXTREMIDADES[x]}
              </option>
            ))}
          </select>
        </label>
        <label className={cx("block text-sm font-medium", !(temPn(c.extremidades) || c.aba) && "opacity-50")}>
          PN dos flanges
          <select className={sel} value={c.pn} disabled={angolini || !(temPn(c.extremidades) || c.aba)} onChange={(e) => setC({ ...c, pn: Number(e.target.value) as PN })}>
            <option value={10}>PN10</option>
            <option value={16}>PN16</option>
            <option value={25}>PN25</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          Comprimento (mm)
          <input className={cx(sel, "num text-right")} inputMode="numeric" value={c.comprimento} onChange={(e) => setC({ ...c, comprimento: e.target.value })} />
        </label>
        <label className={cx("flex min-h-11 items-end gap-2 pb-2.5 text-sm font-medium", angolini && "opacity-50")}>
          <input type="checkbox" className="size-5" checked={c.aba} disabled={angolini} onChange={(e) => setC({ ...c, aba: e.target.checked })} />
          {angolini ? "Aba de vedação (Angolini: pedir cotação)" : "Aba de vedação"}
        </label>
      </div>

      <div className="rounded-xl bg-superficie-2 p-3 text-sm" aria-live="polite">
        {previa.erro ? (
          <p className="text-perigo">{previa.erro}</p>
        ) : previa.descricao ? (
          <>
            <p className="font-semibold">{previa.descricao}</p>
            <p className="text-xs text-texto-suave">{previa.detalhe}</p>
            <p className="num mt-1">
              Custo {moeda(previa.custo)} → <strong>preço {moeda(previa.preco)}</strong> por peça
            </p>
          </>
        ) : (
          <p className="text-texto-suave">Calculando…</p>
        )}
      </div>

      <div className="grid grid-cols-[1fr_auto] items-end gap-2">
        <label className="block text-sm font-medium">
          Quantidade de peças
          <input className={cx(sel, "num text-right")} inputMode="numeric" value={c.quantidade} onChange={(e) => setC({ ...c, quantidade: e.target.value })} />
        </label>
        <Botao
          type="button"
          disabled={ocupado || !previa.descricao}
          onClick={() =>
            iniciar(async () => {
              const r = await adicionarTuboFabricado({ ...pedido, quantidade: c.quantidade });
              setMsg(r.erro ? { erro: r.erro } : { ok: `${previa.descricao} adicionado.` });
            })
          }
        >
          Adicionar
        </Botao>
      </div>
      {msg.erro ? <Aviso tipo="erro">{msg.erro}</Aviso> : null}
      {msg.ok ? <Aviso tipo="ok">{msg.ok}</Aviso> : null}
    </div>
  );
}
