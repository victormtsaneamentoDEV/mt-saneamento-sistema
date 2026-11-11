"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { desmembrarIpi, formatarMultiplicador, totalItem } from "@mt-saneamento/regras";
import { useAvisar, useConfirmar } from "@/components/feedback";
import { Aviso, Botao, Cartao, cx } from "@/components/ui";
import { moeda, qtd } from "@/lib/formato";
import type { ItemOrcamento } from "@/lib/orcamentos";
import { atualizarItem, entregaParaTodos, removerItem } from "../acoes";

const br = (n: number) => String(n).replace(".", ",");

function LinhaItem({ i, editavel, n }: { i: ItemOrcamento; editavel: boolean; n: number }) {
  const inicial = {
    quantidade: br(Number(i.quantidade)),
    multiplicador: formatarMultiplicador(Number(i.multiplicador)),
    aplicacao: i.aplicacao as "ÁGUA" | "ESGOTO",
    entrega: i.entrega ?? "",
    material: i.material,
    descricao: i.descricao,
  };
  const [v, setV] = useState(inicial);
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const confirmar = useConfirmar();
  const avisar = useAvisar();
  const mudou = JSON.stringify(v) !== JSON.stringify(inicial);
  const preco = Number(i.preco_com_ipi);
  const { precoSemIpi, ipiUnitario } = desmembrarIpi(preco, Number(i.aliquota_ipi));
  const margem = (preco / Number(i.custo_com_ipi) - 1) * 100;

  return (
    <div className="p-3">
      <button type="button" onClick={() => setAberto(!aberto)} className="flex w-full items-start gap-3 text-left" disabled={!editavel && false}>
        <span className="num mt-0.5 w-5 shrink-0 text-xs text-texto-suave">{n}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium leading-snug">{i.descricao}</span>
          <span className="block text-xs text-texto-suave">
            {[i.marca ?? (i.origem === "FABRICADO" ? "tubo fabricado" : i.origem.toLowerCase()), i.codigo_fornecedor && `cód. ${i.codigo_fornecedor}`, i.material, i.aplicacao.toLowerCase()].filter(Boolean).join(" · ")}
          </span>
          <span className="num block text-xs text-texto-suave">
            {qtd(Number(i.quantidade))} {i.unidade} × {moeda(preco)} · s/IPI {moeda(precoSemIpi)} · IPI {moeda(ipiUnitario)}
          </span>
          <span className="num block text-xs">
            custo {moeda(Number(i.custo_com_ipi))} × {formatarMultiplicador(Number(i.multiplicador))}
            <span className={cx("ml-1 font-semibold", margem < 0 ? "text-perigo" : margem < 30 ? "text-alerta" : "text-ok")}>
              ({margem.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%)
            </span>
            {i.entrega ? ` · entrega ${/^\d/.test(i.entrega) ? `${i.entrega} dias` : i.entrega.toLowerCase()}` : ""}
          </span>
        </span>
        <span className="num text-sm font-bold">{moeda(totalItem(preco, Number(i.quantidade)))}</span>
      </button>

      {aberto && editavel ? (
        <div className="mt-3 space-y-2 rounded-xl bg-superficie-2 p-3">
          <label className="block text-xs font-medium">
            Descrição na proposta
            <input value={v.descricao} onChange={(e) => setV({ ...v, descricao: e.target.value })} className="mt-1 min-h-10 w-full rounded-lg border border-borda bg-superficie px-2 text-sm" />
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <label className="block text-xs font-medium">
              Quantidade ({i.unidade})
              <input inputMode="decimal" value={v.quantidade} onChange={(e) => setV({ ...v, quantidade: e.target.value })} className="num mt-1 min-h-10 w-full rounded-lg border border-borda bg-superficie px-2 text-right" />
            </label>
            <label className="block text-xs font-medium">
              Multiplicador
              <input inputMode="decimal" value={v.multiplicador} onChange={(e) => setV({ ...v, multiplicador: e.target.value })} className="num mt-1 min-h-10 w-full rounded-lg border border-borda bg-superficie px-2 text-right" />
            </label>
            <label className="block text-xs font-medium">
              Aplicação
              <select value={v.aplicacao} onChange={(e) => setV({ ...v, aplicacao: e.target.value as "ÁGUA" | "ESGOTO" })} className="mt-1 min-h-10 w-full rounded-lg border border-borda bg-superficie px-2 text-sm">
                <option value="ÁGUA">Água</option>
                <option value="ESGOTO">Esgoto</option>
              </select>
            </label>
            <label className="block text-xs font-medium">
              Material
              <input value={v.material} onChange={(e) => setV({ ...v, material: e.target.value })} list="materiais" className="mt-1 min-h-10 w-full rounded-lg border border-borda bg-superficie px-2 text-sm uppercase" />
            </label>
            <label className="block text-xs font-medium">
              Entrega
              <input value={v.entrega} onChange={(e) => setV({ ...v, entrega: e.target.value })} list="entregas" placeholder="dias ou IMEDIATO" className="mt-1 min-h-10 w-full rounded-lg border border-borda bg-superficie px-2 text-sm" />
            </label>
          </div>
          {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Remover item"
              disabled={ocupado}
              onClick={async () => {
                if (!(await confirmar({ titulo: "Remover este item?", texto: i.descricao, botao: "Remover", perigo: true }))) return;
                iniciar(async () => {
                  const r = await removerItem(i.id);
                  setErro(r.erro ?? null);
                  if (!r.erro) avisar("Item removido do orçamento");
                });
              }}
              className="rounded-lg p-2 text-perigo hover:bg-perigo-fundo"
            >
              <Trash2 className="size-4" />
            </button>
            <span className="flex-1" />
            <Botao
              type="button"
              variante="secundario"
              className="min-h-10"
              disabled={!mudou || ocupado}
              onClick={() =>
                iniciar(async () => {
                  const r = await atualizarItem({ itemId: i.id, ...v });
                  setErro(r.erro ?? null);
                  if (!r.erro) setAberto(false);
                })
              }
            >
              {ocupado ? "Salvando…" : "Salvar item"}
            </Botao>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ListaItens({ itens, editavel, orcamentoId }: { itens: ItemOrcamento[]; editavel: boolean; orcamentoId: number }) {
  const [entrega, setEntrega] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  if (!itens.length) return <p className="rounded-2xl border border-dashed border-borda p-6 text-center text-sm text-texto-suave">Nenhum item ainda.</p>;
  return (
    <>
      <Cartao className="divide-y divide-borda">
        {itens.map((i, k) => (
          <LinhaItem key={`${i.id}-${i.preco_com_ipi}-${i.quantidade}-${i.aplicacao}-${i.entrega}-${i.material}-${i.descricao}`} i={i} editavel={editavel} n={k + 1} />
        ))}
      </Cartao>
      <datalist id="materiais">
        <option value="FFD" />
        <option value="FF" />
        <option value="AÇO" />
        <option value="PVC" />
      </datalist>
      <datalist id="entregas">
        <option value="IMEDIATO" />
        <option value="10" />
        <option value="15" />
        <option value="30" />
      </datalist>
      {editavel ? (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-texto-suave">Entrega para todos:</span>
          <input value={entrega} onChange={(e) => setEntrega(e.target.value)} list="entregas" placeholder="dias ou IMEDIATO" className="min-h-9 w-36 rounded-lg border border-borda bg-superficie px-2" />
          <button
            type="button"
            disabled={!entrega || ocupado}
            onClick={() => iniciar(async () => setErro((await entregaParaTodos(orcamentoId, entrega)).erro ?? null))}
            className="rounded-lg border border-borda bg-superficie px-3 py-1.5 font-medium disabled:opacity-50"
          >
            Aplicar
          </button>
          <button
            type="button"
            disabled={ocupado}
            onClick={() => iniciar(async () => setErro((await entregaParaTodos(orcamentoId, "IMEDIATO")).erro ?? null))}
            className="rounded-lg border border-borda bg-superficie px-3 py-1.5 font-medium"
          >
            Todos IMEDIATO
          </button>
          {erro ? <span className="text-perigo">{erro}</span> : null}
        </div>
      ) : null}
    </>
  );
}
