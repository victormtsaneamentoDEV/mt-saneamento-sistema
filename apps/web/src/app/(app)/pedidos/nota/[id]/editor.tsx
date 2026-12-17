"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText } from "lucide-react";
import { useAvisar, useConfirmar } from "@/components/feedback";
import { Aviso, Botao, Cartao, cx } from "@/components/ui";
import type { Database } from "@/lib/supabase/tipos-banco";
import { ajustarItemNota, ajustarNota, cancelarNotaTeste, emitirNotaTeste } from "../../acoes-nota-fiscal";

type Nota = Database["public"]["Tables"]["notas_fiscais"]["Row"];
type Item = Database["public"]["Tables"]["notas_fiscais_itens"]["Row"];

const moeda = (n: number) => Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const pct = (n: number) => `${(Number(n) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
const doc = (d: string | null) => {
  const x = (d ?? "").replace(/\D/g, "");
  if (x.length === 14) return x.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
  if (x.length === 11) return x.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
  return d ?? "";
};

const COR: Record<string, string> = {
  RASCUNHO: "bg-neutro-fundo text-neutro",
  EMITIDA: "bg-ok-fundo text-ok",
  CANCELADA: "bg-perigo-fundo text-perigo",
};
const NOME: Record<string, string> = { RASCUNHO: "Rascunho", EMITIDA: "Emitida (teste)", CANCELADA: "Cancelada" };

export function EditorNota({ nota, itens, podeMexer }: { nota: Nota; itens: Item[]; podeMexer: boolean }) {
  const rascunho = nota.status === "RASCUNHO";
  const edita = podeMexer && rascunho;
  const [natureza, setNatureza] = useState(nota.natureza);
  const [condicao, setCondicao] = useState(nota.condicao_pagamento ?? "");
  const [info, setInfo] = useState(nota.informacoes ?? "");
  const [contribuinte, setContribuinte] = useState(!!nota.contribuinte);
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, iniciar] = useTransition();
  const avisar = useAvisar();
  const confirmar = useConfirmar();
  const router = useRouter();

  function rodar(f: () => Promise<{ erro?: string; ok?: string }>, depois?: () => void) {
    setErro("");
    iniciar(async () => {
      const r = await f();
      if (r.erro) return setErro(r.erro);
      if (r.ok) avisar(r.ok);
      depois?.();
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <Aviso>
        <b>Período de teste:</b> esta nota não vai para a Sefaz e não tem valor fiscal. Serve para treinar e conferir os dados.
      </Aviso>

      <Cartao className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-semibold", COR[nota.status])}>{NOME[nota.status]}</span>
          {nota.emitida_em ? <span className="text-sm text-texto-suave">Emitida em {new Date(nota.emitida_em).toLocaleString("pt-BR")}</span> : null}
          {nota.status !== "RASCUNHO" ? (
            <a
              href={`/api/notas-fiscais/${nota.id}`}
              target="_blank"
              rel="noreferrer"
              className="ml-auto inline-flex items-center gap-1 rounded-lg border border-borda px-3 py-1.5 text-sm font-medium hover:bg-superficie-2"
            >
              <FileText className="size-4" /> DANFE (PDF)
            </a>
          ) : (
            <a
              href={`/api/notas-fiscais/${nota.id}`}
              target="_blank"
              rel="noreferrer"
              className="ml-auto inline-flex items-center gap-1 rounded-lg border border-borda px-3 py-1.5 text-sm font-medium hover:bg-superficie-2"
            >
              <FileText className="size-4" /> Ver prévia
            </a>
          )}
        </div>
        {nota.status === "CANCELADA" ? <Aviso tipo="erro">Cancelada: {nota.motivo_cancelamento}</Aviso> : null}

        <div className="grid gap-3 text-sm md:grid-cols-2">
          <div>
            <div className="text-xs font-semibold uppercase text-texto-suave">Destinatário</div>
            <div className="font-semibold">{nota.cliente_nome}</div>
            <div>CNPJ/CPF {doc(nota.cliente_documento) || <span className="text-perigo">falta</span>} · IE {nota.cliente_ie || "—"}</div>
            <div>
              {nota.cliente_endereco || <span className="text-perigo">endereço falta</span>}
              {nota.cliente_bairro ? ` · ${nota.cliente_bairro}` : ""}
            </div>
            <div>
              {nota.cliente_cidade} / {nota.cliente_uf} {nota.cliente_cep ? `· CEP ${nota.cliente_cep}` : ""}
            </div>
            {edita ? <p className="mt-1 text-xs text-texto-suave">Dado errado do cliente: corrija no cadastro do cliente, descarte e gere de novo.</p> : null}
          </div>
          <div className="space-y-2">
            <label className="block">
              <span className="text-xs font-semibold uppercase text-texto-suave">Natureza da operação</span>
              <input disabled={!edita} value={natureza} onChange={(e) => setNatureza(e.target.value)} className="mt-0.5 w-full rounded-lg border border-borda bg-superficie px-2 py-1.5" />
            </label>
            <label className="block">
              <span className="text-xs font-semibold uppercase text-texto-suave">Condição de pagamento</span>
              <input disabled={!edita} value={condicao} onChange={(e) => setCondicao(e.target.value)} className="mt-0.5 w-full rounded-lg border border-borda bg-superficie px-2 py-1.5" />
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" disabled={!edita} checked={contribuinte} onChange={(e) => setContribuinte(e.target.checked)} />
              Cliente contribuinte de ICMS
            </label>
          </div>
        </div>
        <label className="block text-sm">
          <span className="text-xs font-semibold uppercase text-texto-suave">Informações complementares</span>
          <textarea disabled={!edita} rows={2} value={info} onChange={(e) => setInfo(e.target.value)} className="mt-0.5 w-full rounded-lg border border-borda bg-superficie px-2 py-1.5" />
        </label>
        {edita ? (
          <Botao type="button" variante="secundario" disabled={ocupado} onClick={() => rodar(() => ajustarNota(nota.id, { natureza, condicao, informacoes: info, contribuinte }))}>
            Salvar dados
          </Botao>
        ) : null}
      </Cartao>

      <Cartao className="overflow-x-auto p-0">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-superficie-2 text-left text-xs uppercase text-texto-suave">
            <tr>
              <th className="px-2 py-2">#</th>
              <th className="px-2 py-2">Descrição</th>
              <th className="px-2 py-2">NCM</th>
              <th className="px-2 py-2">CFOP</th>
              <th className="px-2 py-2 text-right">Qtd</th>
              <th className="px-2 py-2 text-right">V. unit.</th>
              <th className="px-2 py-2 text-right">V. total</th>
              <th className="px-2 py-2 text-right">IPI</th>
              <th className="px-2 py-2 text-right">ICMS</th>
              {edita ? <th /> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-borda">
            {itens.map((i) => (
              <LinhaItem key={i.id} notaId={nota.id} item={i} edita={edita} />
            ))}
          </tbody>
        </table>
      </Cartao>

      <Cartao className="grid grid-cols-2 gap-2 p-4 text-sm md:grid-cols-4">
        <Total rotulo="Produtos" v={nota.valor_produtos} />
        <Total rotulo="IPI" v={nota.valor_ipi} />
        <Total rotulo="Base ICMS" v={nota.base_icms} />
        <Total rotulo="ICMS" v={nota.valor_icms} />
        <Total rotulo="PIS" v={nota.valor_pis} />
        <Total rotulo="COFINS" v={nota.valor_cofins} />
        <div className="col-span-2 rounded-lg bg-superficie-2 p-2">
          <div className="text-xs uppercase text-texto-suave">Total da nota</div>
          <div className="text-lg font-bold">{moeda(nota.valor_total)}</div>
        </div>
      </Cartao>

      {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}

      {podeMexer && rascunho ? (
        <div className="flex flex-wrap gap-2">
          <Botao
            type="button"
            disabled={ocupado}
            onClick={async () => {
              const ok = await confirmar({ titulo: "Emitir a nota de teste?", texto: "Ela ganha número e não muda mais. Não vai para a Sefaz.", botao: "Emitir" });
              if (ok) rodar(() => emitirNotaTeste(nota.id));
            }}
          >
            Emitir (teste)
          </Botao>
          <Botao
            type="button"
            variante="secundario"
            disabled={ocupado}
            onClick={async () => {
              const ok = await confirmar({ titulo: "Descartar o rascunho?", texto: "A nota some. Dá para gerar de novo pelo pedido.", botao: "Descartar" });
              if (ok) rodar(() => cancelarNotaTeste(nota.id, ""), () => router.push(`/pedidos/${nota.pedido_id}?aba=entrega`));
            }}
          >
            Descartar
          </Botao>
        </div>
      ) : null}

      {podeMexer && nota.status === "EMITIDA" ? (
        <Cartao className="space-y-2 p-4">
          <h2 className="text-[17px] font-semibold">Cancelar nota</h2>
          <textarea rows={2} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo (mínimo 15 letras)" className="w-full rounded-lg border border-borda bg-superficie px-2 py-1.5 text-sm" />
          <Botao type="button" variante="secundario" disabled={ocupado || motivo.trim().length < 15} onClick={() => rodar(() => cancelarNotaTeste(nota.id, motivo))}>
            Cancelar nota
          </Botao>
        </Cartao>
      ) : null}
    </div>
  );
}

function Total({ rotulo, v }: { rotulo: string; v: number }) {
  return (
    <div>
      <div className="text-xs uppercase text-texto-suave">{rotulo}</div>
      <div className="font-semibold">{moeda(v)}</div>
    </div>
  );
}

function LinhaItem({ notaId, item, edita }: { notaId: number; item: Item; edita: boolean }) {
  const [ncm, setNcm] = useState(item.ncm ?? "");
  const [cfop, setCfop] = useState(item.cfop);
  const [desc, setDesc] = useState(item.descricao);
  const [erro, setErro] = useState("");
  const [ocupado, iniciar] = useTransition();
  const avisar = useAvisar();
  const router = useRouter();
  const mudou = ncm !== (item.ncm ?? "") || cfop !== item.cfop || desc !== item.descricao;
  const semNcm = !/^\d{8}$/.test(ncm);
  const ent = "w-full rounded border border-borda bg-superficie px-1.5 py-1";
  return (
    <tr className="align-top">
      <td className="px-2 py-1.5 text-texto-suave">{item.ordem}</td>
      <td className="px-2 py-1.5">
        {edita ? <input value={desc} onChange={(e) => setDesc(e.target.value)} className={ent} /> : item.descricao}
        {item.industrializado ? <span className="ml-1 text-xs text-texto-suave">(industrializado)</span> : null}
        {erro ? <div className="text-xs text-perigo">{erro}</div> : null}
      </td>
      <td className="w-28 px-2 py-1.5">
        {edita ? <input value={ncm} onChange={(e) => setNcm(e.target.value.replace(/\D/g, "").slice(0, 8))} className={cx(ent, semNcm && "border-perigo")} /> : item.ncm}
      </td>
      <td className="w-20 px-2 py-1.5">{edita ? <input value={cfop} onChange={(e) => setCfop(e.target.value.replace(/\D/g, "").slice(0, 4))} className={ent} /> : item.cfop}</td>
      <td className="px-2 py-1.5 text-right">
        {Number(item.quantidade).toLocaleString("pt-BR")} {item.unidade}
      </td>
      <td className="px-2 py-1.5 text-right">{moeda(item.valor_unitario)}</td>
      <td className="px-2 py-1.5 text-right">{moeda(item.valor_produtos)}</td>
      <td className="px-2 py-1.5 text-right">
        {moeda(item.valor_ipi)}
        <div className="text-xs text-texto-suave">{pct(item.aliquota_ipi)}</div>
      </td>
      <td className="px-2 py-1.5 text-right">
        {moeda(item.valor_icms)}
        <div className="text-xs text-texto-suave">{pct(item.aliquota_icms)}</div>
      </td>
      {edita ? (
        <td className="px-2 py-1.5">
          {mudou ? (
            <button
              type="button"
              disabled={ocupado}
              className="rounded border border-borda px-2 py-1 text-xs font-medium hover:bg-superficie-2"
              onClick={() =>
                iniciar(async () => {
                  setErro("");
                  const r = await ajustarItemNota(notaId, item.id, { ncm, cfop, descricao: desc });
                  if (r.erro) return setErro(r.erro);
                  avisar("Item salvo.");
                  router.refresh();
                })
              }
            >
              Salvar
            </button>
          ) : null}
        </td>
      ) : null}
    </tr>
  );
}
