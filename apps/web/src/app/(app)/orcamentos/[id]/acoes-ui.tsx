"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CopyPlus, Download, FileDown, Trash2, Truck } from "lucide-react";
import { useConfirmar } from "@/components/feedback";
import { Aviso, cx } from "@/components/ui";
import type { StatusOrcamento } from "@/lib/orcamentos";
import { apagarOrcamento, aprovarOrcamento, mudarStatus, novaVersao } from "../acoes";

const PROXIMOS: Record<StatusOrcamento, Array<{ status: StatusOrcamento; rotulo: string; cor?: string }>> = {
  RASCUNHO: [{ status: "ENVIADO", rotulo: "Marcar como enviado" }],
  ENVIADO: [
    { status: "APROVADO", rotulo: "Aprovado (vendeu)", cor: "text-ok" },
    { status: "PERDIDO", rotulo: "Perdido", cor: "text-perigo" },
    { status: "RASCUNHO", rotulo: "Voltar para rascunho" },
  ],
  APROVADO: [],
  PERDIDO: [{ status: "ENVIADO", rotulo: "Reabrir (enviado)" }],
  CANCELADO: [],
};

/**
 * "Baixar PDF": baixa a proposta e, se o orçamento ainda é rascunho (e a pessoa pode mexer), PERGUNTA se vai mandar
 * ao cliente agora — Sim passa para Enviado, Não só baixa (Victor, 02/12/2026; antes passava sozinho e marcava
 * orçamentos baixados só para conferir). "Ver PDF" não muda nada.
 */
export function BaixarPdf({
  id,
  nomeArquivo,
  marcarEnviado,
  className,
  children,
}: {
  id: number;
  nomeArquivo: string;
  marcarEnviado: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const confirmar = useConfirmar();
  return (
    <a
      href={`/orcamentos/${id}/pdf`}
      download={nomeArquivo}
      onClick={async () => {
        if (!marcarEnviado) return;
        const ok = await confirmar({
          titulo: "Vai mandar esta proposta para o cliente agora?",
          texto: "Se sim, o orçamento passa para “Enviado”. Se baixou só para conferir, escolha “Não”.",
          botao: "Sim, marcar como enviado",
          cancelar: "Não, só baixei",
        });
        if (ok) void mudarStatus(id, "ENVIADO").catch(() => undefined);
      }}
      className={className}
    >
      {children}
    </a>
  );
}

export function AcoesOrcamento(p: {
  id: number;
  status: StatusOrcamento;
  atual: boolean;
  podeEditar: boolean;
  nomeArquivo: string;
  celularCliente: string;
  totalTexto: string;
  numeroTexto: string;
  temItens: boolean;
  pedido: { id: number; numero: number } | null;
}) {
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const confirmar = useConfirmar();
  const urlPdf = `/orcamentos/${p.id}/pdf`;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <a
          href={urlPdf}
          target="_blank"
          rel="noopener"
          aria-disabled={!p.temItens}
          className={cx(
            "flex min-h-12 items-center justify-center gap-2 rounded-xl border border-borda bg-superficie text-sm font-semibold",
            !p.temItens && "pointer-events-none opacity-50",
          )}
        >
          <FileDown className="size-4" aria-hidden /> Ver PDF
        </a>
        <BaixarPdf
          id={p.id}
          nomeArquivo={p.nomeArquivo}
          marcarEnviado={p.podeEditar && p.atual && p.status === "RASCUNHO" && p.temItens}
          className={cx(
            "flex min-h-12 items-center justify-center gap-2 rounded-xl bg-marca text-sm font-semibold text-sobre-marca",
            !p.temItens && "pointer-events-none opacity-50",
          )}
        >
          <Download className="size-4" aria-hidden /> Baixar PDF
        </BaixarPdf>
      </div>
      {p.podeEditar && p.atual && p.status === "RASCUNHO" && p.temItens ? (
        <p className="text-[13px] text-texto-suave">Ao baixar o PDF, o sistema pergunta se vai mandar ao cliente; só passa para “Enviado” se você confirmar.</p>
      ) : null}

      {p.podeEditar && p.atual && p.status !== "APROVADO" ? (
        <div className="flex flex-wrap gap-2">
          {PROXIMOS[p.status].map((x) => (
            <button
              key={x.status}
              type="button"
              disabled={ocupado}
              onClick={async () => {
                if (x.status === "APROVADO") {
                  const ok = await confirmar({
                    titulo: "Confirmar a venda?",
                    texto: `Abre o pedido do orçamento nº ${p.numeroTexto} (${p.totalTexto}) e reserva para este cliente os itens que saem do estoque.`,
                    botao: "Confirmar venda",
                  });
                  if (ok) iniciar(async () => setErro((await aprovarOrcamento(p.id))?.erro ?? null));
                } else iniciar(async () => setErro((await mudarStatus(p.id, x.status as never)).erro ?? null));
              }}
              className={cx("rounded-full border border-borda bg-superficie px-3 py-1.5 text-sm font-medium", x.cor)}
            >
              {x.rotulo}
            </button>
          ))}
          <button
            type="button"
            disabled={ocupado}
            onClick={async () => {
              const ok = await confirmar({ titulo: "Criar uma nova versão?", texto: "A versão atual fica guardada no histórico, e você edita a nova.", botao: "Criar nova versão" });
              if (ok) iniciar(async () => setErro((await novaVersao(p.id))?.erro ?? null));
            }}
            className="inline-flex items-center gap-1 rounded-full border border-borda bg-superficie px-3 py-1.5 text-sm font-medium"
          >
            <CopyPlus className="size-4" aria-hidden /> Nova versão
          </button>
        </div>
      ) : null}
      {p.podeEditar && p.status !== "APROVADO" ? (
        <button
          type="button"
          disabled={ocupado}
          onClick={async () => {
            const ok = await confirmar({
              titulo: "Apagar este orçamento?",
              texto: "Apaga todas as versões. Use só para orçamento feito errado. Fica registrado no histórico de alterações.",
              botao: "Apagar orçamento",
              perigo: true,
            });
            if (ok) iniciar(async () => setErro((await apagarOrcamento(p.id))?.erro ?? null));
          }}
          className="inline-flex items-center gap-1 text-sm font-medium text-perigo"
        >
          <Trash2 className="size-4" aria-hidden /> Apagar orçamento feito errado
        </button>
      ) : null}
      {p.pedido ? (
        <Link
          href={`/pedidos/${p.pedido.id}`}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-ok-fundo text-sm font-semibold text-ok"
        >
          <Truck className="size-4" aria-hidden /> Vendido. Abrir o pedido nº {p.pedido.numero}
        </Link>
      ) : null}
      {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
    </div>
  );
}
