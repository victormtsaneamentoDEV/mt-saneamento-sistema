"use client";

import { useState, useTransition } from "react";
import { FileText, Trash2 } from "lucide-react";
import { useAvisar, useConfirmar } from "@/components/feedback";
import { Aviso, Botao, Cartao } from "@/components/ui";
import { anexarNota, removerNota } from "../acoes-nota";

export interface NotaDoPedido {
  id: number;
  numero: string;
  serie: string | null;
  chave: string;
  emitidaEm: string | null;
  valor: number | null;
  transportadora: string | null;
  destinatario: string | null;
  temPdf: boolean;
}

const moeda = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Nota fiscal do pedido (Victor, 14/12/2026): a Logística anexa o XML (e a DANFE em PDF) emitidos no emissor de sempre. */
export function NotasDoPedido({ pedidoId, notas, podeAnexar, podeTirar }: { pedidoId: number; notas: NotaDoPedido[]; podeAnexar: boolean; podeTirar: boolean }) {
  const [xml, setXml] = useState<File | null>(null);
  const [pdf, setPdf] = useState<File | null>(null);
  const [msg, setMsg] = useState<{ erro?: string; aviso?: string }>({});
  const [ocupado, iniciar] = useTransition();
  const avisar = useAvisar();
  const confirmar = useConfirmar();

  function soltar(files: FileList | null) {
    for (const f of Array.from(files ?? [])) {
      if (/\.xml$/i.test(f.name)) setXml(f);
      else if (/\.pdf$/i.test(f.name)) setPdf(f);
    }
  }

  function enviar() {
    if (!xml) return setMsg({ erro: "Escolha o XML da nota." });
    const fd = new FormData();
    fd.set("pedido_id", String(pedidoId));
    fd.set("xml", xml);
    if (pdf) fd.set("pdf", pdf);
    setMsg({});
    iniciar(async () => {
      const r = await anexarNota(fd);
      if (r.erro) return setMsg({ erro: r.erro });
      setXml(null);
      setPdf(null);
      setMsg({ aviso: r.aviso });
      if (r.ok) avisar(r.ok);
    });
  }

  return (
    <Cartao className="mt-3 space-y-3 p-4">
      <h2 className="text-[17px] font-semibold">Nota fiscal</h2>
      {notas.length ? (
        <ul className="divide-y divide-borda">
          {notas.map((n) => (
            <li key={n.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
              <FileText className="size-4 text-texto-suave" />
              <span className="font-semibold">
                NF {n.numero}
                {n.serie ? `-${n.serie}` : ""}
              </span>
              {n.valor !== null ? <span className="num">{moeda(n.valor)}</span> : null}
              {n.emitidaEm ? <span className="text-texto-suave">{new Date(n.emitidaEm).toLocaleDateString("pt-BR")}</span> : null}
              {n.transportadora ? <span className="text-texto-suave">· {n.transportadora}</span> : null}
              <span className="ml-auto flex gap-2">
                <a href={`/api/notas/${n.id}?tipo=xml`} className="rounded-lg border border-borda px-2 py-1 text-xs font-medium hover:bg-superficie-2">
                  XML
                </a>
                {n.temPdf ? (
                  <a href={`/api/notas/${n.id}?tipo=pdf`} target="_blank" rel="noreferrer" className="rounded-lg border border-borda px-2 py-1 text-xs font-medium hover:bg-superficie-2">
                    DANFE
                  </a>
                ) : null}
                {podeTirar ? (
                  <button
                    type="button"
                    aria-label="Tirar nota"
                    disabled={ocupado}
                    onClick={async () => {
                      const ok = await confirmar({ titulo: `Tirar a NF ${n.numero} do pedido?`, texto: "Os arquivos anexados são apagados.", botao: "Tirar" });
                      if (!ok) return;
                      iniciar(async () => {
                        const r = await removerNota(n.id);
                        if (r.erro) setMsg({ erro: r.erro });
                        else if (r.ok) avisar(r.ok);
                      });
                    }}
                    className="p-1 text-texto-suave hover:text-perigo"
                  >
                    <Trash2 className="size-4" />
                  </button>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-texto-suave">Nenhuma nota anexada.</p>
      )}

      {podeAnexar ? (
        <div className="space-y-2">
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              soltar(e.dataTransfer.files);
            }}
            className="flex cursor-pointer flex-col items-center gap-1 rounded-[10px] border-2 border-dashed border-borda-forte p-5 text-center text-sm"
          >
            Arraste o XML da nota (e o PDF da DANFE, se tiver) ou toque para escolher
            <span className="text-xs text-texto-suave">
              {xml ? `XML: ${xml.name}` : "XML: falta"} · {pdf ? `DANFE: ${pdf.name}` : "DANFE: opcional"}
            </span>
            <input type="file" multiple accept=".xml,.pdf,application/xml,text/xml,application/pdf" className="sr-only" onChange={(e) => soltar(e.target.files)} />
          </label>
          <Botao type="button" onClick={enviar} disabled={!xml || ocupado}>
            {ocupado ? "Anexando…" : "Anexar nota"}
          </Botao>
          <p className="text-xs text-texto-suave">O sistema lê o nº, o valor e a transportadora do XML e preenche o pedido.</p>
        </div>
      ) : null}
      {msg.erro ? <Aviso tipo="erro">{msg.erro}</Aviso> : null}
      {msg.aviso ? <Aviso>{msg.aviso}</Aviso> : null}
    </Cartao>
  );
}
