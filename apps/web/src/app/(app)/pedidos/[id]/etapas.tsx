"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { Aviso, Botao, Campo, Cartao, cx } from "@/components/ui";
import { AJUDA_PROXIMA, ETAPAS, NOME_ETAPA, etapaAnterior, proximaEtapa, type Etapa } from "@/lib/pedidos";
import { mudarEtapa } from "../acoes";

export function Etapas(p: {
  pedidoId: number;
  etapa: Etapa;
  podeConduzir: boolean;
  pendentes: number;
  entradaRecebida: boolean;
  nf: string;
  transportadora: string;
  rastreio: string;
}) {
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const [envio, setEnvio] = useState<{ nf: string; transportadora: string; rastreio: string } | null>(null);
  const cancelado = p.etapa === "CANCELADO";
  const atual = ETAPAS.indexOf(p.etapa);
  const proxima = proximaEtapa(p.etapa);
  const anterior = etapaAnterior(p.etapa);

  // Por que não dá para avançar ainda (mesma regra do banco, só para avisar antes).
  const bloqueio =
    proxima === "CONFIRMADO" && p.pendentes > 0
      ? `Falta definir ${p.pendentes} ${p.pendentes === 1 ? "item" : "itens"} (estoque, encomendar ou fabricar).`
      : proxima === "PAGO" && !p.entradaRecebida
        ? "Falta registrar a entrada (ou o à vista) como recebida, em Pagamento."
        : null;

  function ir(para: Etapa, extra: { texto?: string; nf?: string; transportadora?: string; rastreio?: string } = {}) {
    setErro(null);
    iniciar(async () => {
      const r = await mudarEtapa({ pedidoId: p.pedidoId, para, ...extra });
      if (r.erro) setErro(r.erro);
      else setEnvio(null);
    });
  }

  return (
    <Cartao className="p-4">
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-2" aria-label="Etapas do pedido">
        {ETAPAS.map((e, i) => {
          const feito = !cancelado && i < atual;
          const agora = !cancelado && i === atual;
          return (
            <li key={e} className="flex shrink-0 items-center gap-1" aria-current={agora ? "step" : undefined}>
              <span
                className={cx(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                  agora ? "bg-marca text-sobre-marca" : feito ? "bg-ok-fundo text-ok" : "bg-superficie-2 text-texto-suave",
                )}
              >
                {feito ? <Check className="size-3" aria-hidden /> : null}
                {NOME_ETAPA[e]}
              </span>
              {i < ETAPAS.length - 1 ? <span className="h-px w-3 bg-borda" aria-hidden /> : null}
            </li>
          );
        })}
      </ol>

      {cancelado ? <p className="mt-3 text-sm font-semibold text-neutro">Pedido cancelado. As reservas de estoque foram liberadas.</p> : null}
      {p.etapa === "ENTREGUE" ? <p className="mt-3 text-sm font-semibold text-ok">Pedido entregue. ✅</p> : null}

      {p.podeConduzir && proxima ? (
        <div className="mt-4 space-y-3">
          {AJUDA_PROXIMA[p.etapa] ? <p className="text-sm text-texto-suave">{AJUDA_PROXIMA[p.etapa]}</p> : null}
          {bloqueio ? <Aviso>{bloqueio}</Aviso> : null}

          {envio ? (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                ir("ENVIADO", envio);
              }}
              className="grid gap-3 rounded-xl border border-borda p-3 sm:grid-cols-3"
            >
              <Campo rotulo="Nota fiscal" name="nf-envio" value={envio.nf} onChange={(e) => setEnvio({ ...envio, nf: e.target.value })} inputMode="numeric" />
              <Campo rotulo="Transportadora" name="transp-envio" value={envio.transportadora} onChange={(e) => setEnvio({ ...envio, transportadora: e.target.value })} />
              <Campo rotulo="Rastreio (opcional)" name="rastreio-envio" value={envio.rastreio} onChange={(e) => setEnvio({ ...envio, rastreio: e.target.value })} />
              <div className="flex gap-2 sm:col-span-3">
                <Botao type="submit" disabled={ocupado}>
                  {ocupado ? "Enviando…" : "Confirmar envio e baixar estoque"}
                </Botao>
                <Botao type="button" variante="secundario" onClick={() => setEnvio(null)}>
                  Voltar
                </Botao>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Botao
                type="button"
                disabled={ocupado || Boolean(bloqueio)}
                onClick={() => {
                  if (proxima === "ENVIADO") setEnvio({ nf: p.nf, transportadora: p.transportadora, rastreio: p.rastreio });
                  else if (proxima === "CONFERENCIA") ir(proxima, { texto: "Conferência iniciada." });
                  else ir(proxima);
                }}
              >
                {ocupado ? "Salvando…" : `Avançar para ${NOME_ETAPA[proxima]}`}
              </Botao>
              {anterior ? (
                <Botao type="button" variante="secundario" disabled={ocupado} onClick={() => ir(anterior, { texto: `Voltou para ${NOME_ETAPA[anterior]}.` })}>
                  Voltar para {NOME_ETAPA[anterior]}
                </Botao>
              ) : null}
            </div>
          )}

          {p.etapa !== "ENVIADO" ? (
            <button
              type="button"
              disabled={ocupado}
              onClick={() => {
                const motivo = prompt("Cancelar o pedido? As reservas de estoque serão liberadas. Informe o motivo:");
                if (motivo !== null) {
                  if (!motivo.trim()) setErro("Informe o motivo do cancelamento.");
                  else ir("CANCELADO", { texto: motivo.trim() });
                }
              }}
              className="text-sm font-medium text-perigo"
            >
              Cancelar pedido
            </button>
          ) : null}
        </div>
      ) : null}
      {!p.podeConduzir && proxima && !cancelado ? <p className="mt-3 text-sm text-texto-suave">As etapas do pedido são conduzidas pelos vendedores.</p> : null}
      {erro ? (
        <div className="mt-3">
          <Aviso tipo="erro">{erro}</Aviso>
        </div>
      ) : null}
    </Cartao>
  );
}
