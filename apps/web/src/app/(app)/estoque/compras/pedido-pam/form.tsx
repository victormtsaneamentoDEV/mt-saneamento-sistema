"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { SeletorProduto } from "@/components/seletor-produto";
import { Aviso, Botao, Campo, Cartao, cx } from "@/components/ui";
import { moeda, qtd } from "@/lib/formato";
import { erroQuantidade, lerQuantidade } from "@/lib/quantidade";
import type { ProdutoBusca } from "../../acoes";
import { criarPedidoPam, precoPamDoProduto } from "../acoes";

export interface ItemSugerido {
  produtoId: string;
  codigo: string;
  descricao: string;
  figura: string;
  unidade: string;
  pn: string | null;
  saldo: number;
  minimo: number;
  aCaminho: number;
  /** Preço de TABELA (sem desconto), com IPI. */
  preco: number | null;
  extra?: boolean;
}

export function FormPedidoPam({ sugestao, descontoPadrao }: { sugestao: ItemSugerido[]; descontoPadrao: number }) {
  const router = useRouter();
  const [itens, setItens] = useState<ItemSugerido[]>(sugestao);
  const [qtds, setQtds] = useState<Record<string, string>>({});
  const [previsao, setPrevisao] = useState("");
  const [obs, setObs] = useState("");
  // Desconto escolhido na hora (Victor, 19/11/2026: "deixar a % para escolher e ver o que vai bater").
  const [descontoTxt, setDescontoTxt] = useState(String(Math.round(descontoPadrao * 10000) / 100).replace(".", ","));
  const descontoPct = Number(descontoTxt.replace(",", ".").trim());
  const descontoOk = descontoTxt.trim() !== "" && Number.isFinite(descontoPct) && descontoPct >= 0 && descontoPct < 50;
  const fator = descontoOk ? 1 - descontoPct / 100 : 1;
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, iniciar] = useTransition();

  const lidos = useMemo(
    () =>
      itens.map((i) => {
        const t = (qtds[i.produtoId] ?? "").trim();
        return { i, q: t ? lerQuantidade(t) : null, erro: t ? erroQuantidade(t, i.unidade) : null };
      }),
    [itens, qtds],
  );
  const escolhidos = lidos.filter((l) => l.q !== null && l.q > 0 && !l.erro);
  const total = escolhidos.reduce((a, l) => a + (l.i.preco ?? 0) * fator * l.q!, 0);
  const totalTabela = escolhidos.reduce((a, l) => a + (l.i.preco ?? 0) * l.q!, 0);

  function adicionar(p: ProdutoBusca) {
    setErro(null);
    if (itens.some((i) => i.produtoId === p.id)) return setErro(`${p.descricao} já está na lista.`);
    setItens((xs) => [
      ...xs,
      { produtoId: p.id, codigo: p.codigo, descricao: p.descricao, figura: "", unidade: p.unidade, pn: null, saldo: p.saldo, minimo: 0, aCaminho: 0, preco: null, extra: true },
    ]);
    // Preço de tabela do item colocado à mão (para o total e a conferência do desconto).
    precoPamDoProduto(p.id).then((r) => {
      if (r.preco === null && !r.sap) setErro(`${p.descricao} não tem código SAP: coloque no Ajuste do produto ou tire do pedido.`);
      setItens((xs) => xs.map((x) => (x.produtoId === p.id ? { ...x, preco: r.preco, figura: r.figura, codigo: r.sap ?? x.codigo } : x)));
    });
  }

  function gerar() {
    if (lidos.some((l) => l.erro)) return setErro("Confira as quantidades marcadas em vermelho.");
    if (!descontoOk) return setErro("Desconto de 0 a 49,99%.");
    iniciar(async () => {
      const r = await criarPedidoPam({ previsao, observacoes: obs, desconto: descontoPct / 100, itens: escolhidos.map((l) => ({ produtoId: l.i.produtoId, quantidade: l.q! })) });
      if (r.erro) setErro(r.erro);
      else router.push(`/estoque/compras/${r.id}`);
    });
  }

  return (
    <div className="space-y-4">
      <Cartao className="divide-y divide-borda">
        {lidos.map(({ i, erro: e }) => (
          <div key={i.produtoId} className="flex items-center gap-3 px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {i.descricao}
                {i.pn ? <span className="ml-1.5 text-xs font-medium text-texto-suave">PN {i.pn}</span> : null}
              </p>
              <p className="num truncate text-xs text-texto-suave">
                SAP {i.codigo}
                {i.figura ? ` · ${i.figura}` : ""}
                {i.preco !== null ? ` · ${moeda(i.preco * fator)} un.` : ""}
              </p>
              <p className="num text-xs">
                <span className={cx(i.saldo <= 0 ? "text-perigo" : "text-alerta", "font-semibold")}>tem {qtd(i.saldo)}</span>
                {i.extra ? null : <span className="text-texto-suave"> · mínimo {qtd(i.minimo)}</span>}
                {i.aCaminho > 0 ? <span className="text-texto-suave"> · a caminho {qtd(i.aCaminho)}</span> : null}
              </p>
              {e ? <p className="text-xs text-perigo">{e}</p> : null}
            </div>
            <input
              aria-label={`Quantidade de ${i.descricao}`}
              value={qtds[i.produtoId] ?? ""}
              inputMode={i.unidade === "UN" ? "numeric" : "decimal"}
              placeholder={i.unidade}
              onChange={(ev) => setQtds((q) => ({ ...q, [i.produtoId]: ev.target.value }))}
              className={cx("num min-h-11 w-20 rounded-xl border bg-superficie px-2 text-right", e ? "border-perigo" : "border-borda")}
            />
            {i.extra ? (
              <button
                type="button"
                aria-label="Tirar da lista"
                onClick={() => setItens((xs) => xs.filter((x) => x.produtoId !== i.produtoId))}
                className="rounded-lg p-2 text-texto-suave hover:bg-superficie-2"
              >
                <Trash2 className="size-4" />
              </button>
            ) : null}
          </div>
        ))}
        {!itens.length ? <p className="px-4 py-5 text-center text-sm text-texto-suave">Nenhum item da PAM está acabando agora.</p> : null}
      </Cartao>
      <div>
        <p className="mb-1.5 text-sm font-medium">Pedir outro item da PAM</p>
        <SeletorProduto aoEscolher={adicionar} placeholder="Buscar produto (código SAP, descrição, DN)" />
      </div>
      <div className="rounded-[10px] border border-borda bg-superficie p-3">
        <div className="flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Desconto PAM (%)</span>
            <input
              aria-label="Desconto PAM (%)"
              value={descontoTxt}
              inputMode="decimal"
              onChange={(e) => setDescontoTxt(e.target.value)}
              className={cx("num min-h-11 w-24 rounded-xl border bg-superficie px-2 text-right", descontoOk ? "border-borda" : "border-perigo")}
            />
          </label>
          <div className="num text-sm">
            <p className="text-texto-suave">Tabela: {moeda(totalTabela)}</p>
            <p className="font-semibold">Com desconto: {moeda(total)}</p>
          </div>
        </div>
        <p className="mt-1.5 text-xs text-texto-suave">Mude a % até bater com o valor que a PAM passou. Depois de gerado, dá para trocar na tela do pedido.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Previsão de chegada" name="previsao" type="date" value={previsao} onChange={(e) => setPrevisao(e.target.value)} />
        <Campo rotulo="Observações (não sai no pedido)" name="obs" value={obs} onChange={(e) => setObs(e.target.value)} placeholder="opcional" />
      </div>
      {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
      <Botao type="button" className="w-full text-base" onClick={gerar} disabled={enviando || !escolhidos.length}>
        {enviando
          ? "Gerando…"
          : `Gerar pedido (${escolhidos.length} ${escolhidos.length === 1 ? "item" : "itens"}${total > 0 ? ` · ${moeda(total)}` : ""})`}
      </Botao>
      <p className="text-center text-xs text-texto-suave">Nada entra no estoque agora: os itens ficam a caminho até chegar.</p>
    </div>
  );
}
