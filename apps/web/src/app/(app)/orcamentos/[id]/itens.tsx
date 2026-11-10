"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { desmembrarIpi, totalItem } from "@mt-saneamento/regras";
import { Aviso, Botao, Cartao, cx } from "@/components/ui";
import { moeda, qtd } from "@/lib/formato";
import type { ItemOrcamento } from "@/lib/orcamentos";
import { atualizarItem, prazoParaTodos, removerItem } from "../acoes";

const br = (n: number) => String(n).replace(".", ",");

function LinhaItem({ i, editavel, n }: { i: ItemOrcamento; editavel: boolean; n: number }) {
  const inicial = {
    quantidade: br(Number(i.quantidade)),
    multiplicador: br(Number(i.multiplicador)),
    aplicacao: i.aplicacao as "ÁGUA" | "ESGOTO",
    prazo: i.prazo_entrega_dias === null ? "" : String(i.prazo_entrega_dias),
    descricao: i.descricao,
  };
  const [v, setV] = useState(inicial);
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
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
            {[i.marca ?? i.origem.toLowerCase(), i.codigo_fornecedor && `cód. ${i.codigo_fornecedor}`, i.aplicacao.toLowerCase()].filter(Boolean).join(" · ")}
          </span>
          <span className="num block text-xs text-texto-suave">
            {qtd(Number(i.quantidade))} {i.unidade} × {moeda(preco)} · s/IPI {moeda(precoSemIpi)} · IPI {moeda(ipiUnitario)}
          </span>
          <span className="num block text-xs">
            custo {moeda(Number(i.custo_com_ipi))} × {br(Number(i.multiplicador))}
            <span className={cx("ml-1 font-semibold", margem < 0 ? "text-perigo" : margem < 30 ? "text-alerta" : "text-ok")}>
              ({margem.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%)
            </span>
            {i.prazo_entrega_dias !== null ? ` · entrega ${i.prazo_entrega_dias} dias` : ""}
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
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
              Entrega (dias)
              <input inputMode="numeric" value={v.prazo} onChange={(e) => setV({ ...v, prazo: e.target.value })} className="num mt-1 min-h-10 w-full rounded-lg border border-borda bg-superficie px-2 text-right" />
            </label>
          </div>
          {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Remover item"
              disabled={ocupado}
              onClick={() => {
                if (confirm("Remover este item?")) iniciar(async () => setErro((await removerItem(i.id)).erro ?? null));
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
  const [prazo, setPrazo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  if (!itens.length) return <p className="rounded-2xl border border-dashed border-borda p-6 text-center text-sm text-texto-suave">Nenhum item ainda.</p>;
  return (
    <>
      <Cartao className="divide-y divide-borda">
        {itens.map((i, k) => (
          <LinhaItem key={`${i.id}-${i.preco_com_ipi}-${i.quantidade}-${i.aplicacao}-${i.prazo_entrega_dias}-${i.descricao}`} i={i} editavel={editavel} n={k + 1} />
        ))}
      </Cartao>
      {editavel ? (
        <div className="mt-2 flex items-center gap-2 text-sm">
          <span className="text-texto-suave">Entrega para todos os itens:</span>
          <input inputMode="numeric" value={prazo} onChange={(e) => setPrazo(e.target.value)} placeholder="dias" className="num min-h-9 w-16 rounded-lg border border-borda bg-superficie px-2 text-right" />
          <button
            type="button"
            disabled={!prazo || ocupado}
            onClick={() => iniciar(async () => setErro((await prazoParaTodos(orcamentoId, prazo)).erro ?? null))}
            className="rounded-lg border border-borda bg-superficie px-3 py-1.5 font-medium disabled:opacity-50"
          >
            Aplicar
          </button>
          {erro ? <span className="text-perigo">{erro}</span> : null}
        </div>
      ) : null}
    </>
  );
}
