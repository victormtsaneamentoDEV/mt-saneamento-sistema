"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CopyPlus, FileDown, Share2, Trash2, Truck, Users } from "lucide-react";
import { useConfirmar } from "@/components/feedback";
import { Aviso, Botao, cx } from "@/components/ui";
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

  /** Celular: abre o menu do aparelho (WhatsApp, e-mail…) já com o PDF anexado. Computador: baixa o PDF. */
  const [aviso, setAviso] = useState<string | null>(null);

  /**
   * destino "cliente": celular → menu de compartilhar; computador → baixa o PDF e abre a conversa do cliente.
   * destino "escolher" (grupo ou outro contato): celular → menu de compartilhar (lá aparecem os grupos);
   *   computador → baixa o PDF, copia a mensagem e abre o WhatsApp Web para escolher o grupo.
   * (O WhatsApp não permite abrir um GRUPO nem anexar arquivo por link; só o menu de compartilhar do aparelho faz isso.)
   */
  function compartilhar(destino: "cliente" | "escolher") {
    setErro(null);
    setAviso(null);
    iniciar(async () => {
      try {
        const r = await fetch(urlPdf);
        if (!r.ok) throw new Error(`O servidor não conseguiu gerar o PDF (erro ${r.status}). Tente de novo; se continuar, avise o administrador.`);
        const arquivo = new File([await r.blob()], p.nomeArquivo, { type: "application/pdf" });
        const texto = `Segue a proposta nº ${p.numeroTexto} da MT Saneamento (total ${p.totalTexto}).`;
        const celular = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        if (celular && navigator.canShare?.({ files: [arquivo] })) {
          await navigator.share({ files: [arquivo], title: p.nomeArquivo, text: texto });
          return;
        }
        // Computador: baixa o PDF com o nome certo.
        const a = document.createElement("a");
        a.href = URL.createObjectURL(arquivo);
        a.download = p.nomeArquivo;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        const cel = p.celularCliente.replace(/\D/g, "");
        if (destino === "cliente" && cel.length >= 10) {
          window.open(`https://web.whatsapp.com/send?phone=55${cel}&text=${encodeURIComponent(texto)}`, "_blank", "noopener");
          setAviso("PDF baixado. Na conversa do cliente que abriu, arraste o arquivo (ou clique no clipe 📎) para anexar.");
        } else {
          await navigator.clipboard?.writeText(texto).catch(() => undefined);
          window.open("https://web.whatsapp.com/", "_blank", "noopener");
          setAviso(
            destino === "cliente"
              ? "PDF baixado. O cliente está sem celular cadastrado: no WhatsApp Web, escolha a conversa, cole a mensagem (Ctrl+V) e arraste o PDF."
              : "PDF baixado e mensagem copiada. No WhatsApp Web, abra o grupo, cole a mensagem (Ctrl+V) e arraste o PDF para a conversa.",
          );
        }
      } catch (e) {
        if ((e as Error).name !== "AbortError") setErro((e as Error).message || "Não foi possível gerar/compartilhar o PDF.");
      }
    });
  }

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
        <Botao type="button" onClick={() => compartilhar("cliente")} disabled={ocupado || !p.temItens}>
          <Share2 className="size-4" aria-hidden /> {ocupado ? "Gerando…" : "WhatsApp do cliente"}
        </Botao>
      </div>
      <button
        type="button"
        onClick={() => compartilhar("escolher")}
        disabled={ocupado || !p.temItens}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-borda bg-superficie text-sm font-semibold disabled:opacity-50"
      >
        <Users className="size-4" aria-hidden /> Enviar para grupo ou outro contato
      </button>
      {aviso ? <Aviso>{aviso}</Aviso> : null}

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
          <Truck className="size-4" aria-hidden /> Vendido — abrir pedido nº {p.pedido.numero}
        </Link>
      ) : null}
      {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
    </div>
  );
}
