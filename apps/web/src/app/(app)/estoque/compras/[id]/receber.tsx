"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PackageCheck } from "lucide-react";
import { useAvisar, useConfirmar } from "@/components/feedback";
import { Aviso, Botao, Campo, Cartao } from "@/components/ui";
import { qtd } from "@/lib/formato";
import { erroQuantidade, lerQuantidade } from "@/lib/quantidade";
import { cancelarCompra, receberCompra } from "../acoes";

interface ItemFalta {
  id: number;
  descricao: string;
  unidade: string;
  falta: number;
}

/** Chegou a mercadoria: confere as quantidades (já vem o que falta), informa a NF e lança a entrada no estoque. */
export function Receber({
  compraId,
  itens,
  podeReceber,
  podeCancelar,
}: {
  compraId: number;
  itens: ItemFalta[];
  podeReceber: boolean;
  podeCancelar: boolean;
}) {
  const router = useRouter();
  const confirmar = useConfirmar();
  const avisar = useAvisar();
  const [nota, setNota] = useState("");
  // Cada linha = uma quantidade com a sua NF; o mesmo item pode ter várias linhas (várias NFs).
  const [linhas, setLinhas] = useState<Array<{ chave: number; itemId: number; qtd: string; nota: string }>>(() =>
    itens.map((i, k) => ({ chave: k, itemId: i.id, qtd: qtd(i.falta), nota: "" })),
  );
  const [estado, setEstado] = useState<{ erro?: string; ok?: string }>({});
  const [ocupado, iniciar] = useTransition();

  const porId = new Map(itens.map((i) => [i.id, i]));
  const lidas = linhas.map((l) => {
    const i = porId.get(l.itemId)!;
    const t = l.qtd.trim();
    const n = t ? lerQuantidade(t) : 0;
    return { ...l, item: i, n, erro: t && t !== "0" ? erroQuantidade(t, i.unidade) : null };
  });
  const somaItem = new Map<number, number>();
  for (const l of lidas) somaItem.set(l.itemId, (somaItem.get(l.itemId) ?? 0) + (l.n ?? 0));
  const passou = (id: number) => (somaItem.get(id) ?? 0) > porId.get(id)!.falta + 1e-9;
  const comQtd = lidas.filter((l) => (l.n ?? 0) > 0);
  const totalItens = new Set(comQtd.map((l) => l.itemId)).size;
  const semNota = comQtd.some((l) => !l.nota.trim() && !nota.trim());
  const nfs = [...new Set(comQtd.map((l) => l.nota.trim() || nota.trim()))];

  function mudar(chave: number, campo: "qtd" | "nota", v: string) {
    setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, [campo]: v } : l)));
  }
  function outraNf(itemId: number) {
    setLinhas((ls) => {
      const pos = ls.map((l) => l.itemId).lastIndexOf(itemId);
      const nova = { chave: Math.max(...ls.map((l) => l.chave)) + 1, itemId, qtd: "", nota: "" };
      return [...ls.slice(0, pos + 1), nova, ...ls.slice(pos + 1)];
    });
  }
  function tirar(chave: number) {
    setLinhas((ls) => ls.filter((l) => l.chave !== chave));
  }

  async function receber() {
    if (lidas.some((l) => l.erro) || itens.some((i) => passou(i.id))) return setEstado({ erro: "Confira as quantidades marcadas em vermelho." });
    if (semNota) return setEstado({ erro: "Informe a NF de cada linha (ou a NF geral)." });
    const parcial = itens.some((i) => (somaItem.get(i.id) ?? 0) < i.falta);
    const ok = await confirmar({
      titulo: "Lançar a entrada no estoque?",
      texto: `${totalItens} ${totalItens === 1 ? "item entra" : "itens entram"} no estoque com ${nfs.length === 1 ? "a NF" : "as NFs"} ${nfs.join(", ")}.${parcial ? " O que não chegou continua a caminho." : ""}`,
      botao: "Lançar entrada",
    });
    if (!ok) return;
    iniciar(async () => {
      const r = await receberCompra({ compraId, nota, itens: comQtd.map((l) => ({ itemId: l.itemId, quantidade: l.n ?? 0, nota: l.nota })) });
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
          <p className="text-sm text-texto-suave">Já vem o que falta (0 = não chegou). Item em mais de uma NF: “+ outra NF”.</p>
          <Campo rotulo="NF geral (vale para as linhas sem NF)" name="nota" value={nota} onChange={(e) => setNota(e.target.value)} placeholder="ex.: NF 12345" />
          <div className="divide-y divide-borda rounded-xl border border-borda">
            {lidas.map((l, k) => {
              const primeira = k === 0 || lidas[k - 1].itemId !== l.itemId;
              const ultima = k === lidas.length - 1 || lidas[k + 1].itemId !== l.itemId;
              const vermelho = !!l.erro || passou(l.itemId);
              return (
                <div key={l.chave} className="px-3 py-2">
                  {primeira ? <p className="mb-1 truncate text-sm">{l.item.descricao}</p> : null}
                  <div className="flex items-center gap-2">
                    <input
                      aria-label={`Quantidade que chegou de ${l.item.descricao}`}
                      value={l.qtd}
                      inputMode={l.item.unidade === "UN" ? "numeric" : "decimal"}
                      onChange={(e) => mudar(l.chave, "qtd", e.target.value)}
                      className={`num min-h-10 w-24 rounded-lg border bg-superficie px-2 text-right ${vermelho ? "border-perigo" : "border-borda"}`}
                    />
                    <span className="w-8 text-xs text-texto-suave">{l.item.unidade}</span>
                    <input
                      aria-label={`NF de ${l.item.descricao}`}
                      value={l.nota}
                      onChange={(e) => mudar(l.chave, "nota", e.target.value)}
                      placeholder={nota.trim() || "NF"}
                      className="min-h-10 min-w-0 flex-1 rounded-lg border border-borda bg-superficie px-2 text-sm"
                    />
                    {!primeira ? (
                      <button type="button" onClick={() => tirar(l.chave)} className="px-1 text-sm text-perigo" aria-label="Tirar esta linha">
                        ✕
                      </button>
                    ) : null}
                  </div>
                  {ultima ? (
                    <div className="mt-1 flex justify-between text-xs">
                      <button type="button" onClick={() => outraNf(l.itemId)} className="font-medium text-marca">
                        + outra NF
                      </button>
                      {passou(l.itemId) ? <span className="text-perigo">Máximo {qtd(l.item.falta)}</span> : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
          <Botao type="button" className="w-full text-base" onClick={receber} disabled={ocupado || semNota || !totalItens}>
            {ocupado ? "Lançando…" : `Lançar entrada (${totalItens} ${totalItens === 1 ? "item" : "itens"})`}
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
