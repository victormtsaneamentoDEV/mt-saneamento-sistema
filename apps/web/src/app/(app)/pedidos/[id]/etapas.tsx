"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, MessageSquare, MoreHorizontal } from "lucide-react";
import { useAvisar, useConfirmar } from "@/components/feedback";
import { Aviso, Botao, Campo, cx } from "@/components/ui";
import { AJUDA_PROXIMA, NOME_ETAPA, etapaAnterior, etapasDoPedido, podeAvancar, proximaEtapa, type Etapa } from "@/lib/pedidos";
import { conferirFinanceiro, mudarEtapa, voltarParaOrcamento } from "../acoes";
import { useRouter } from "next/navigation";

/** Barra de progresso das etapas + texto "Etapa X de N · depois: Y". */
export function Progresso({ etapa, temFabricar }: { etapa: Etapa; temFabricar: boolean }) {
  const ETAPAS = etapasDoPedido(temFabricar);
  const atual = etapa === "PAGO" || etapa === "CONFIRMADO" ? ETAPAS.indexOf("PALETIZADO") : ETAPAS.indexOf(etapa);
  const cancelado = etapa === "CANCELADO";
  const proxima = proximaEtapa(etapa, temFabricar);
  return (
    <div>
      <ol className={cx("grid gap-1", ETAPAS.length === 6 ? "grid-cols-6" : "grid-cols-5")} aria-label="Etapas do pedido">
        {ETAPAS.map((e, i) => (
          <li
            key={e}
            title={NOME_ETAPA[e]}
            aria-current={i === atual ? "step" : undefined}
            className={cx("h-1.5 rounded-full", cancelado ? "bg-neutro-fundo" : i < atual ? "bg-marca" : i === atual ? "bg-marca" : "bg-borda")}
          >
            <span className="sr-only">
              {NOME_ETAPA[e]}
              {i < atual ? " (feita)" : i === atual ? " (atual)" : ""}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-[13px] text-texto-suave">
        {cancelado ? (
          <strong className="text-neutro">Pedido cancelado · reservas liberadas</strong>
        ) : etapa === "ENTREGUE" ? (
          <strong className="text-ok">Entregue · pedido concluído</strong>
        ) : (
          <>
            <strong className="text-texto">{NOME_ETAPA[etapa]}</strong> · etapa {atual + 1} de {ETAPAS.length}{proxima ? ` · depois: ${NOME_ETAPA[proxima]}` : ""}
          </>
        )}
      </p>
    </div>
  );
}

interface PropsAcao {
  pedidoId: number;
  etapa: Etapa;
  papel: string;
  temFabricar: boolean;
  pendentes: number;
  entradaRecebida: boolean;
  nf: string;
  transportadora: string;
  rastreio: string;
  destino: string;
}

type Envio = { nf: string; transportadora: string; rastreio: string; destino: string };

/** Financeiro conferiu? Não trava o pedido (Victor, 14/12/2026): só registra e avisa o vendedor. */
export function ConferenciaFinanceiro(p: { pedidoId: number; conferidoEm: string | null; conferidoPor: string | null; podeConferir: boolean }) {
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const avisar = useAvisar();
  if (p.conferidoEm) {
    const d = new Date(p.conferidoEm).toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba" });
    return (
      <p className="flex items-center gap-1.5 text-[13px] text-ok">
        <CheckCircle2 className="size-4" aria-hidden /> Financeiro conferiu em {d}
        {p.conferidoPor ? ` · ${p.conferidoPor.split(" ")[0]}` : ""}
      </p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="flex items-center gap-1.5 text-[13px] text-alerta">
        <AlertCircle className="size-4" aria-hidden /> Financeiro ainda não conferiu
      </p>
      {p.podeConferir ? (
        <Botao
          type="button"
          variante="secundario"
          className="min-h-9 px-3 text-sm"
          disabled={ocupado}
          onClick={() => {
            setErro(null);
            iniciar(async () => {
              const r = await conferirFinanceiro({ pedidoId: p.pedidoId });
              if (r.erro) setErro(r.erro);
              else avisar("Conferência do financeiro registrada");
            });
          }}
        >
          {ocupado ? "Salvando…" : "Marcar como conferido"}
        </Botao>
      ) : null}
      {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
    </div>
  );
}

function useMudarEtapa(pedidoId: number) {
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const avisar = useAvisar();
  function ir(para: Etapa, extra: { texto?: string; nf?: string; transportadora?: string; rastreio?: string; destino?: string } = {}, depois?: () => void) {
    setErro(null);
    iniciar(async () => {
      const r = await mudarEtapa({ pedidoId, para, ...extra });
      if (r.erro) setErro(r.erro);
      else {
        depois?.();
        avisar(para === "CANCELADO" ? "Pedido cancelado e reservas liberadas" : para === "ENVIADO" ? "Enviado: os itens saíram do estoque" : `Pedido em ${NOME_ETAPA[para]} · setor avisado`);
      }
    });
  }
  return { erro, setErro, ocupado, ir };
}

/** Menu "⋯" com voltar etapa e cancelar (ações raras ficam fora do caminho). */
export function MaisAcoes(p: { pedidoId: number; etapa: Etapa; podeConduzir: boolean; temFabricar: boolean }) {
  const confirmar = useConfirmar();
  const { erro, ocupado, ir } = useMudarEtapa(p.pedidoId);
  const anterior = etapaAnterior(p.etapa, p.temFabricar);
  const podeCancelar = !["ENVIADO", "ENTREGUE", "CANCELADO"].includes(p.etapa);
  const podeVoltarOrc = !["ENVIADO", "ENTREGUE"].includes(p.etapa);
  const router = useRouter();
  const [erroOrc, setErroOrc] = useState<string | null>(null);
  if (!p.podeConduzir || (!anterior && !podeCancelar && !podeVoltarOrc)) return null;
  return (
    <div className="relative">
      <details className="group">
        <summary aria-label="Mais ações do pedido" className="inline-flex size-10 cursor-pointer list-none items-center justify-center rounded-full hover:bg-superficie-2">
          <MoreHorizontal className="size-5" aria-hidden />
        </summary>
        <div className="absolute right-0 z-30 mt-1 w-60 overflow-hidden rounded-xl border border-borda bg-superficie shadow-[var(--sombra)]">
          {anterior ? (
            <button
              type="button"
              disabled={ocupado}
              onClick={() => ir(anterior, { texto: `Voltou para ${NOME_ETAPA[anterior]}.` })}
              className="block w-full px-4 py-3 text-left text-sm hover:bg-superficie-2"
            >
              Voltar para {NOME_ETAPA[anterior]}
            </button>
          ) : null}
          {podeVoltarOrc ? (
            <button
              type="button"
              disabled={ocupado}
              onClick={async () => {
                const r = await confirmar({
                  titulo: "Voltar para orçamento?",
                  texto: "O pedido é apagado, o que saiu do estoque volta e o orçamento fica em rascunho para editar. Depois é só aprovar de novo.",
                  botao: "Voltar para orçamento",
                  perigo: true,
                });
                if (!r) return;
                const res = await voltarParaOrcamento(p.pedidoId);
                if (res.erro) setErroOrc(res.erro);
                else router.push(res.orcamentoId ? `/orcamentos/${res.orcamentoId}` : "/pedidos");
              }}
              className="block w-full border-t border-borda px-4 py-3 text-left text-sm hover:bg-superficie-2"
            >
              Voltar para orçamento (rascunho)
            </button>
          ) : null}
          {podeCancelar ? (
            <button
              type="button"
              disabled={ocupado}
              onClick={async () => {
                const r = await confirmar({
                  titulo: "Cancelar este pedido?",
                  texto: "As reservas de estoque voltam a ficar disponíveis. Fica registrado no histórico.",
                  botao: "Cancelar pedido",
                  perigo: true,
                  pedirTexto: { rotulo: "Motivo", obrigatorio: true, placeholder: "Ex.: cliente desistiu da obra" },
                });
                if (r) ir("CANCELADO", { texto: r.texto });
              }}
              className="block w-full border-t border-borda px-4 py-3 text-left text-sm font-medium text-perigo hover:bg-perigo-fundo"
            >
              Cancelar pedido
            </button>
          ) : null}
        </div>
      </details>
      {erro || erroOrc ? (
        <div className="absolute right-0 z-30 mt-1 w-72">
          <Aviso tipo="erro">{erro ?? erroOrc}</Aviso>
        </div>
      ) : null}
    </div>
  );
}

/** Rodapé fixo: o que falta + botão da próxima etapa (e o formulário de envio, em janela). */
export function BarraAcao(p: PropsAcao) {
  const { erro, setErro, ocupado, ir } = useMudarEtapa(p.pedidoId);
  const [envio, setEnvio] = useState<Envio | null>(null);
  const proxima = proximaEtapa(p.etapa, p.temFabricar);
  if (!proxima || p.etapa === "CANCELADO") return null;
  const pode = podeAvancar(p.papel, p.etapa, proxima);

  const bloqueio =
    p.etapa === "VENDIDO" && p.pendentes > 0
      ? `Falta definir ${p.pendentes} ${p.pendentes === 1 ? "item" : "itens"} para mandar para a separação`
      : null;
  const ajuda = bloqueio ?? AJUDA_PROXIMA[p.etapa];
  const rotulo =
    proxima === "CONFERENCIA" ? "Mandar para a separação"
    : proxima === "FABRICACAO" ? "Separado: mandar para a fábrica"
    : proxima === "PALETIZADO" ? (p.etapa === "FABRICACAO" ? "Fabricado: mandar para paletização" : "Separado: mandar para paletização")
    : proxima === "ENVIADO" ? "Marcar como enviado"
    : proxima === "ENTREGUE" ? "Marcar como entregue"
    : `Avançar para ${NOME_ETAPA[proxima]}`;

  return (
    <>
      <div className="h-36 md:h-28" aria-hidden />
      <div className="fixed inset-x-0 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-10 border-t border-borda bg-superficie shadow-[0_-6px_16px_rgb(15_27_51/0.06)] md:sticky md:bottom-0 md:-mx-8 md:mt-6 md:px-8">
        <div className="mx-auto max-w-6xl space-y-2 px-4 py-3 md:px-0">
          {ajuda ? (
            <p className={cx("flex items-start gap-1.5 text-[13px]", bloqueio ? "text-alerta" : "text-texto-suave")}>
              {bloqueio ? <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> : null}
              {ajuda}
            </p>
          ) : null}
          {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
          <div className="flex gap-2 md:justify-end">
            <Link href="?aba=historico#comentar" scroll={false} aria-label="Comentar" className="inline-flex size-[3.25rem] shrink-0 items-center justify-center rounded-xl border border-borda-forte bg-superficie md:w-auto md:gap-2 md:px-4 md:text-sm md:font-semibold">
              <MessageSquare className="size-5" aria-hidden />
              <span className="hidden md:inline">Comentar</span>
            </Link>
            {pode ? (
              <Botao
                type="button"
                className="min-h-[3.25rem] flex-1 text-[15px] md:flex-none md:px-6"
                disabled={ocupado || Boolean(bloqueio)}
                onClick={() => {
                  setErro(null);
                  if (proxima === "ENVIADO") setEnvio({ nf: p.nf, transportadora: p.transportadora, rastreio: p.rastreio, destino: p.destino });
                  else ir(proxima);
                }}
              >
                {ocupado ? "Salvando…" : rotulo}
              </Botao>
            ) : null}
          </div>
        </div>
      </div>
      {envio ? (
        <JanelaEnvio
          inicial={envio}
          ocupado={ocupado}
          fechar={() => setEnvio(null)}
          enviar={(v) => ir("ENVIADO", v, () => setEnvio(null))}
          erro={erro}
        />
      ) : null}
    </>
  );
}

function JanelaEnvio(p: {
  inicial: Envio;
  ocupado: boolean;
  erro: string | null;
  fechar: () => void;
  enviar: (v: Envio) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [v, setV] = useState(p.inicial);
  const { fechar } = p;
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    const cancelar = (e: Event) => {
      e.preventDefault();
      fechar();
    };
    d.addEventListener("cancel", cancelar);
    return () => d.removeEventListener("cancel", cancelar);
  }, [fechar]);
  return (
    <dialog ref={ref} aria-labelledby="envio-titulo" className="janela m-auto w-[calc(100%-2rem)] max-w-md rounded-[10px] border-0 bg-superficie p-0 text-texto shadow-[var(--sombra)]">
      <form
        noValidate
        className="space-y-3 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          p.enviar(v);
        }}
      >
        <h2 id="envio-titulo" className="text-lg font-bold">
          Marcar como enviado
        </h2>
        <p className="text-sm text-texto-suave">Os itens reservados saem do estoque agora.</p>
        <Campo rotulo="Destino (para onde vão os itens)" name="destino-envio" value={v.destino} onChange={(e) => setV({ ...v, destino: e.target.value })} />
        <Campo rotulo="Nota fiscal" name="nf-envio" value={v.nf} onChange={(e) => setV({ ...v, nf: e.target.value })} inputMode="numeric" />
        <Campo rotulo="Transportadora" name="transp-envio" value={v.transportadora} onChange={(e) => setV({ ...v, transportadora: e.target.value })} />
        <Campo rotulo="Rastreio (opcional)" name="rastreio-envio" value={v.rastreio} onChange={(e) => setV({ ...v, rastreio: e.target.value })} />
        {p.erro ? <Aviso tipo="erro">{p.erro}</Aviso> : null}
        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <Botao type="button" variante="secundario" onClick={p.fechar}>
            Voltar
          </Botao>
          <Botao type="submit" disabled={p.ocupado}>
            {p.ocupado ? "Salvando…" : "Confirmar e tirar do estoque"}
          </Botao>
        </div>
      </form>
    </dialog>
  );
}
