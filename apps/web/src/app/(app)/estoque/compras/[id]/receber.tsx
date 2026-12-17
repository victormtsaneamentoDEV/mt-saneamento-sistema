"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileUp, PackageCheck, X } from "lucide-react";
import { useAvisar, useConfirmar } from "@/components/feedback";
import { Aviso, Botao, Cartao } from "@/components/ui";
import { qtd } from "@/lib/formato";
import { lerNotaCompra } from "@/lib/nfe";
import { erroQuantidade, lerQuantidade } from "@/lib/quantidade";
import { cancelarCompra, desfazerEntrada, receberCompra } from "../acoes";

interface ItemFalta {
  id: number;
  descricao: string;
  unidade: string;
  falta: number;
  codigos: string[];
}

const norm = (t: string) => t.toUpperCase().replace(/[\s\-_.]/g, "");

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
  const nota = ""; // NF vem só do XML anexado
  // Cada linha = uma quantidade com a sua NF; o mesmo item pode ter várias linhas (várias NFs).
  const [linhas, setLinhas] = useState<Array<{ chave: number; itemId: number; qtd: string; nota: string }>>(() =>
    itens.map((i, k) => ({ chave: k, itemId: i.id, qtd: qtd(i.falta), nota: "" })),
  );
  const [xmls, setXmls] = useState<Array<{ nome: string; numero: string; texto: string; fora: string[] }>>([]);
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

  // Anexar o XML da NF: lê número e itens, acha o item da compra pelo código (nosso, SAP ou do fornecedor) ou nome
  // e já preenche quantidade e NF (Victor, 17/12/2026: "anexar as NF ao invés de escrever").
  async function anexar(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    const novas: typeof xmls = [];
    const erros: string[] = [];
    let ls = linhas;
    for (const f of Array.from(arquivos)) {
      if (!/\.xml$/i.test(f.name)) {
        erros.push(`${f.name}: anexe o XML da nota.`);
        continue;
      }
      const texto = await f.text();
      const n = lerNotaCompra(texto);
      if ("erro" in n) {
        erros.push(`${f.name}: ${n.erro}`);
        continue;
      }
      if (xmls.some((x) => x.numero === n.numero) || novas.some((x) => x.numero === n.numero)) continue;
      const nf = `NF ${n.numero}`;
      const fora: string[] = [];
      for (const it of n.itens) {
        const alvo = itens.find(
          (i) =>
            (it.codigo && i.codigos.some((c) => norm(c) === norm(it.codigo!))) || norm(i.descricao) === norm(it.descricao),
        );
        if (!alvo || !it.quantidade) {
          fora.push(it.descricao);
          continue;
        }
        // Primeira NF do item ocupa a linha vazia; as seguintes viram linhas novas.
        const vazia = ls.find((l) => l.itemId === alvo.id && !l.nota.trim());
        const linha = { chave: Math.max(0, ...ls.map((l) => l.chave)) + 1, itemId: alvo.id, qtd: qtd(it.quantidade), nota: nf };
        if (vazia) ls = ls.map((l) => (l.chave === vazia.chave ? { ...linha, chave: l.chave } : l));
        else {
          const pos = ls.map((l) => l.itemId).lastIndexOf(alvo.id);
          ls = [...ls.slice(0, pos + 1), linha, ...ls.slice(pos + 1)];
        }
      }
      novas.push({ nome: f.name, numero: n.numero, texto, fora });
    }
    // Itens que nenhuma NF trouxe ficam com 0 (não chegaram).
    const todas = [...xmls, ...novas];
    if (todas.length) ls = ls.map((l) => (l.nota.trim() ? l : { ...l, qtd: "0" }));
    setLinhas(ls);
    setXmls(todas);
    setEstado(erros.length ? { erro: erros.join(" ") } : {});
  }

  // Tirar um XML anexado errado (antes de lançar): some com as linhas dessa NF.
  function tirarXml(numero: string) {
    const nf = `NF ${numero}`;
    const resto = xmls.filter((x) => x.numero !== numero);
    const ls = linhas.filter((l) => l.nota !== nf);
    for (const i of itens)
      if (!ls.some((l) => l.itemId === i.id))
        ls.push({ chave: Math.max(0, ...ls.map((l) => l.chave)) + 1, itemId: i.id, qtd: resto.length ? "0" : qtd(i.falta), nota: "" });
    const ordem = new Map(itens.map((i, k) => [i.id, k]));
    ls.sort((a, b) => ordem.get(a.itemId)! - ordem.get(b.itemId)!);
    setLinhas(ls);
    setXmls(resto);
  }

  function mudar(chave: number, campo: "qtd" | "nota", v: string) {
    setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, [campo]: v } : l)));
  }
  async function receber() {
    if (lidas.some((l) => l.erro) || itens.some((i) => passou(i.id))) return setEstado({ erro: "Confira as quantidades marcadas em vermelho." });
    if (semNota) return setEstado({ erro: "Anexe o XML da nota dos itens que chegaram (ou deixe 0)." });
    const parcial = itens.some((i) => (somaItem.get(i.id) ?? 0) < i.falta);
    const ok = await confirmar({
      titulo: "Lançar a entrada no estoque?",
      texto: `${totalItens} ${totalItens === 1 ? "item entra" : "itens entram"} no estoque com ${nfs.length === 1 ? "a NF" : "as NFs"} ${nfs.join(", ")}.${parcial ? " O que não chegou continua a caminho." : ""}`,
      botao: "Lançar entrada",
    });
    if (!ok) return;
    iniciar(async () => {
      const r = await receberCompra({ compraId, nota, itens: comQtd.map((l) => ({ itemId: l.itemId, quantidade: l.n ?? 0, nota: l.nota })), xmls: xmls.map((x) => x.texto) });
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
            className="flex min-h-20 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-borda-forte px-3 text-sm font-semibold text-marca">
            <FileUp className="size-5" aria-hidden /> Arraste aqui o XML das notas (ou toque para escolher)
            <input type="file" accept=".xml,text/xml,application/xml" multiple className="sr-only" onChange={(e) => { anexar(e.target.files); e.target.value = ""; }} />
          </label>
          {xmls.length ? (
            <ul className="divide-y divide-borda rounded-xl border border-borda text-xs">
              {xmls.map((x) => (
                <li key={x.numero} className="flex items-center gap-2 px-3 py-2">
                  <p className="min-w-0 flex-1">
                    <span className="font-semibold">NF {x.numero}</span>
                    {x.fora.length ? <span className="text-alerta"> · fora desta compra: {x.fora.join(", ")}</span> : null}
                  </p>
                  <button
                    type="button"
                    onClick={() => tirarXml(x.numero)}
                    aria-label={`Remover NF ${x.numero}`}
                    className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-perigo/40 px-2.5 font-semibold text-perigo"
                  >
                    <X className="size-4" aria-hidden /> Remover
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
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
                    <span className={`min-w-0 flex-1 truncate text-sm ${l.nota ? "font-semibold" : "text-texto-suave"}`}>{l.nota || "sem NF"}</span>
                  </div>
                  {ultima && passou(l.itemId) ? <p className="mt-1 text-xs text-perigo">Máximo {qtd(l.item.falta)}</p> : null}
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
