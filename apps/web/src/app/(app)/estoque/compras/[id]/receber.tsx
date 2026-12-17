"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, FileUp, PackageCheck, X } from "lucide-react";
import { useAvisar, useConfirmar } from "@/components/feedback";
import { Aviso, Botao, Cartao } from "@/components/ui";
import { moeda, qtd } from "@/lib/formato";
import { erroQuantidade, lerQuantidade } from "@/lib/quantidade";
import { anexarNotasCompra, cancelarCompra, desfazerEntrada, receberCompra, removerNotaCompra } from "../acoes";

interface ItemFalta {
  id: number;
  descricao: string;
  unidade: string;
  falta: number;
}

interface NotaXml {
  id: number;
  numero: string;
  fornecedor: string | null;
  valor: number | null;
  usada: boolean;
  fora: string[];
}

/**
 * Chegou a mercadoria (Victor, 17/12/2026): o XML das NFs só fica guardado no pedido de compra; a quantidade que chegou
 * é digitada à mão (as notas vêm misturadas com outros pedidos). A entrada leva as NFs ainda não usadas.
 */
export function Receber({
  compraId,
  itens,
  notas,
  podeReceber,
  podeCancelar,
}: {
  compraId: number;
  itens: ItemFalta[];
  notas: NotaXml[];
  podeReceber: boolean;
  podeCancelar: boolean;
}) {
  const router = useRouter();
  const confirmar = useConfirmar();
  const avisar = useAvisar();
  const [qtds, setQtds] = useState<Record<number, string>>({});
  const [estado, setEstado] = useState<{ erro?: string; ok?: string }>({});
  const [ocupado, iniciar] = useTransition();

  const novas = notas.filter((n) => !n.usada);
  const documento = novas.map((n) => `NF ${n.numero}`).join(", ");
  const lidas = itens.map((i) => {
    const t = (qtds[i.id] ?? "").trim();
    const n = t ? lerQuantidade(t) : 0;
    const erro = t && t !== "0" ? erroQuantidade(t, i.unidade) : null;
    return { ...i, n, erro: erro ?? (n !== null && n > i.falta ? `Máximo ${qtd(i.falta)}` : null) };
  });
  const totalItens = lidas.filter((l) => (l.n ?? 0) > 0).length;

  function anexar(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    const fd = new FormData();
    for (const f of Array.from(arquivos)) fd.append("xml", f);
    iniciar(async () => {
      const r = await anexarNotasCompra(compraId, fd);
      setEstado(r.erro ? { erro: r.erro } : {});
      if (r.ok) avisar(r.ok);
      router.refresh();
    });
  }

  async function remover(n: NotaXml) {
    if (!(await confirmar({ titulo: `Remover a NF ${n.numero}?`, texto: "O XML sai deste pedido de compra.", botao: "Remover", perigo: true }))) return;
    iniciar(async () => {
      const r = await removerNotaCompra(n.id, compraId);
      avisar(r.ok ?? r.erro ?? "");
      router.refresh();
    });
  }

  async function receber() {
    if (lidas.some((l) => l.erro)) return setEstado({ erro: "Confira as quantidades marcadas em vermelho." });
    if (!novas.length) return setEstado({ erro: "Anexe o XML da nota antes de lançar." });
    const parcial = lidas.some((l) => (l.n ?? 0) < l.falta);
    const ok = await confirmar({
      titulo: "Lançar a entrada no estoque?",
      texto: `${totalItens} ${totalItens === 1 ? "item entra" : "itens entram"} no estoque com ${documento}.${parcial ? " O que não chegou continua a caminho." : ""}`,
      botao: "Lançar entrada",
    });
    if (!ok) return;
    iniciar(async () => {
      const r = await receberCompra({ compraId, nota: documento, itens: lidas.map((l) => ({ itemId: l.id, quantidade: l.n ?? 0 })) });
      if (r.ok) {
        avisar(r.ok);
        router.refresh();
      } else setEstado(r);
    });
  }

  async function cancelar() {
    const ok = await confirmar({
      titulo: "Cancelar esta compra?",
      texto: "O que ainda não chegou deixa de aparecer como a caminho. O que já entrou no estoque continua lá.",
      botao: "Cancelar compra",
      perigo: true,
    });
    if (!ok) return;
    iniciar(async () => {
      const r = await cancelarCompra(compraId);
      if (r.ok) {
        avisar(r.ok);
        router.refresh();
      } else setEstado(r);
    });
  }

  return (
    <div className="space-y-4">
      {podeReceber ? (
        <Cartao className="space-y-3 p-4">
          <h2 className="flex items-center gap-1.5 font-semibold">
            <PackageCheck className="size-5 text-marca" aria-hidden /> Chegou? Lançar a entrada
          </h2>
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              anexar(e.dataTransfer.files);
            }}
            className="flex min-h-20 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-borda-forte px-3 text-sm font-semibold text-marca"
          >
            <FileUp className="size-5" aria-hidden /> {ocupado ? "Guardando…" : "Arraste aqui o XML das notas (ou toque para escolher)"}
            <input
              type="file"
              accept=".xml,text/xml,application/xml"
              multiple
              className="sr-only"
              onChange={(e) => {
                anexar(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
          {notas.length ? (
            <ul className="divide-y divide-borda rounded-xl border border-borda text-xs">
              {notas.map((n) => (
                <li key={n.id} className="flex items-center gap-2 px-3 py-2">
                  <p className="min-w-0 flex-1">
                    <span className="font-semibold">NF {n.numero}</span>
                    {n.fornecedor ? ` · ${n.fornecedor}` : ""}
                    {n.valor !== null ? ` · ${moeda(n.valor)}` : ""}
                    {n.usada ? <span className="text-texto-suave"> · já lançada</span> : null}
                    {n.fora.length ? <span className="block text-alerta">Fora desta compra: {n.fora.join(", ")}</span> : null}
                  </p>
                  <a
                    href={`/api/compras/notas/${n.id}`}
                    download
                    className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-borda-forte px-2.5 font-semibold text-marca"
                  >
                    <Download className="size-4" aria-hidden /> XML
                  </a>
                  {!n.usada ? (
                    <button
                      type="button"
                      onClick={() => remover(n)}
                      disabled={ocupado}
                      className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-perigo/40 px-2.5 font-semibold text-perigo"
                    >
                      <X className="size-4" aria-hidden /> Remover
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
          <p className="text-sm text-texto-suave">Digite a quantidade que chegou (vazio = não chegou).</p>
          <div className="divide-y divide-borda rounded-xl border border-borda">
            {lidas.map((l) => (
              <div key={l.id} className="flex items-center gap-2 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{l.descricao}</p>
                  <p className="text-xs text-texto-suave">falta {qtd(l.falta)} {l.unidade}</p>
                </div>
                <input
                  aria-label={`Quantidade que chegou de ${l.descricao}`}
                  value={qtds[l.id] ?? ""}
                  placeholder="0"
                  inputMode={l.unidade === "UN" ? "numeric" : "decimal"}
                  onChange={(e) => setQtds((q) => ({ ...q, [l.id]: e.target.value }))}
                  className={`num min-h-10 w-24 rounded-lg border bg-superficie px-2 text-right ${l.erro ? "border-perigo" : "border-borda"}`}
                />
                <span className="w-8 text-xs text-texto-suave">{l.unidade}</span>
              </div>
            ))}
          </div>
          <Botao type="button" className="w-full text-base" onClick={receber} disabled={ocupado || !novas.length || !totalItens}>
            {ocupado ? "Aguarde…" : !novas.length ? "Anexe o XML da nota" : `Lançar entrada (${totalItens} ${totalItens === 1 ? "item" : "itens"})`}
          </Botao>
        </Cartao>
      ) : (
        <Aviso>Quando a mercadoria chegar, o Estoque (ou Gerente/Admin) lança a entrada por aqui.</Aviso>
      )}
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      {estado.ok ? <Aviso tipo="ok">{estado.ok}</Aviso> : null}
      {podeCancelar ? (
        <button type="button" onClick={cancelar} disabled={ocupado} className="w-full py-3 text-sm font-medium text-perigo">
          Cancelar compra
        </button>
      ) : null}
    </div>
  );
}

/** Desfaz a entrada de uma NF já lançada (estorno no estoque); depois é só anexar a nota certa. */
export function DesfazerNf({ compraId, nota }: { compraId: number; nota: string }) {
  const router = useRouter();
  const confirmar = useConfirmar();
  const avisar = useAvisar();
  const [ocupado, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={ocupado}
      className="text-xs font-medium text-perigo"
      onClick={async () => {
        const ok = await confirmar({
          titulo: `Desfazer a entrada da ${nota}?`,
          texto: "Os itens dessa nota saem do estoque (estorno) e voltam a ficar a caminho. Depois é só anexar a nota certa.",
          botao: "Desfazer entrada",
          perigo: true,
        });
        if (!ok) return;
        iniciar(async () => {
          const r = await desfazerEntrada(compraId, nota);
          avisar(r.ok ?? r.erro ?? "");
          router.refresh();
        });
      }}
    >
      {ocupado ? "Desfazendo…" : "Desfazer"}
    </button>
  );
}
