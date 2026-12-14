"use client";

import { useState, useTransition } from "react";
import { FileUp, Trash2 } from "lucide-react";
import { Aviso, Botao, Cartao, cx } from "@/components/ui";
import { criarOrcamentoDeFora, lerOrcamentoDeFora, type ItemConferido, type LeituraExterna } from "../acoes-importar";

const moeda = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const br = (n: number | null) => (n === null ? "" : String(n).replace(".", ","));
const num = (s: string) => {
  const t = s.trim().replace(/\s/g, "");
  if (!t) return NaN;
  return Number(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
};

interface Linha {
  descricao: string;
  unidade: string;
  quantidade: string;
  preco: string;
  ipi: string;
  prazo: string | null;
}

/**
 * "Importar orçamento feito fora" (Victor, 14/12/2026): arrasta o PDF/Excel, a IA copia, o vendedor confere e cria.
 * Os itens ficam com o preço do documento.
 */
export function ImportarDeFora() {
  const [arrastando, setArrastando] = useState(false);
  const [lido, setLido] = useState<LeituraExterna | null>(null);
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [cadastrar, setCadastrar] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [lendo, iniciarLeitura] = useTransition();
  const [criando, iniciarCriacao] = useTransition();

  function ler(arquivo: File | undefined) {
    if (!arquivo) return;
    setErro(null);
    setLido(null);
    const fd = new FormData();
    fd.set("arquivo", arquivo);
    iniciarLeitura(async () => {
      const r = await lerOrcamentoDeFora(fd);
      if (r.erro || !r.dados) return setErro(r.erro ?? "Não consegui ler.");
      setLido(r);
      setLinhas(
        r.dados.itens.map((i) => ({
          descricao: i.descricao,
          unidade: i.unidade,
          quantidade: br(i.quantidade),
          preco: br(i.preco_unitario),
          ipi: br(i.ipi_pct),
          prazo: i.prazo_entrega,
        })),
      );
    });
  }

  const itens: ItemConferido[] = linhas.map((l) => ({
    descricao: l.descricao,
    unidade: l.unidade,
    quantidade: num(l.quantidade),
    preco: num(l.preco),
    ipi: l.ipi.trim() ? num(l.ipi) : null,
    prazo: l.prazo,
  }));
  const soma = itens.reduce((a, i) => a + (i.quantidade > 0 && i.preco >= 0 ? Math.round(i.quantidade * i.preco * 100) / 100 : 0), 0);
  const totalDoc = lido?.dados?.total_documento ?? null;
  const bate = totalDoc === null || Math.abs(totalDoc - soma) < 0.05;
  const mudar = (k: number, campo: keyof Linha, v: string) =>
    setLinhas((ls) => ls.map((l, j) => (j === k ? { ...l, [campo]: v } : l)));

  function criar() {
    if (!lido?.dados) return;
    setErro(null);
    iniciarCriacao(async () => {
      const r = await criarOrcamentoDeFora({
        dados: lido.dados!,
        itens,
        clienteId: lido.cliente?.id ?? null,
        cadastrarCliente: cadastrar,
        arquivo: lido.arquivo ?? "",
      });
      if (r?.erro) setErro(r.erro);
    });
  }

  const d = lido?.dados;
  return (
    <Cartao className="space-y-4 p-4">
      <div>
        <h2 className="text-[17px] font-semibold">Importar orçamento feito fora do sistema</h2>
        <p className="text-sm text-texto-suave">
          Arraste o PDF ou o Excel (.xlsx). O sistema copia cliente, condições e itens com os mesmos preços; você confere antes
          de criar. Depois segue normal: Enviado, Aprovado, pedido.
        </p>
      </div>

      {!d ? (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setArrastando(true);
          }}
          onDragLeave={() => setArrastando(false)}
          onDrop={(e) => {
            e.preventDefault();
            setArrastando(false);
            ler(e.dataTransfer.files?.[0]);
          }}
          className={cx(
            "flex cursor-pointer flex-col items-center gap-2 rounded-[10px] border-2 border-dashed p-8 text-center text-sm",
            arrastando ? "border-marca bg-marca-suave" : "border-borda-forte",
            lendo && "pointer-events-none opacity-60",
          )}
        >
          <FileUp className="size-7 text-texto-suave" />
          {lendo ? "Lendo o orçamento… (pode levar 1 minuto)" : "Arraste aqui ou toque para escolher o arquivo"}
          <input
            type="file"
            accept=".pdf,.xlsx,application/pdf"
            className="sr-only"
            onChange={(e) => ler(e.target.files?.[0])}
          />
        </label>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-1 text-sm sm:grid-cols-2">
            <p>
              <b>Arquivo:</b> {lido?.arquivo}
            </p>
            {d.numero_proposta ? (
              <p>
                <b>Nº da proposta:</b> {d.numero_proposta}
              </p>
            ) : null}
            <p className="sm:col-span-2">
              <b>Cliente:</b> {d.cliente_nome ?? "não encontrado no documento"}
              {d.cliente_documento ? ` — ${d.cliente_documento}` : ""}
            </p>
            {lido?.cliente ? (
              <p className="text-ok sm:col-span-2">Cliente já cadastrado: {lido.cliente.razao_social} (será usado).</p>
            ) : d.cliente_nome ? (
              <label className="flex items-center gap-2 sm:col-span-2">
                <input type="checkbox" checked={cadastrar} onChange={(e) => setCadastrar(e.target.checked)} />
                Cliente não está cadastrado: cadastrar agora
              </label>
            ) : null}
            {d.condicao_pagamento ? <p>Pagamento: {d.condicao_pagamento}</p> : null}
            {d.prazo_entrega ? <p>Prazo: {d.prazo_entrega}</p> : null}
            {d.frete ? <p>Frete: {d.frete}</p> : null}
            {d.validade_dias ? <p>Validade: {d.validade_dias} dias</p> : null}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-xs text-texto-suave">
                <tr>
                  <th className="p-1">#</th>
                  <th className="p-1">Descrição</th>
                  <th className="p-1">Un.</th>
                  <th className="p-1">Qtd.</th>
                  <th className="p-1">Valor unit. c/ IPI</th>
                  <th className="p-1">IPI %</th>
                  <th className="p-1 text-right">Total</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {linhas.map((l, k) => {
                  const i = itens[k];
                  const ok = i.quantidade > 0 && i.preco >= 0;
                  return (
                    <tr key={k} className="border-t border-borda align-top">
                      <td className="p-1 pt-2">{k + 1}</td>
                      <td className="p-1">
                        <textarea
                          value={l.descricao}
                          onChange={(e) => mudar(k, "descricao", e.target.value)}
                          rows={2}
                          className="w-full rounded border border-borda bg-superficie px-2 py-1"
                        />
                      </td>
                      <td className="p-1">
                        <input value={l.unidade} onChange={(e) => mudar(k, "unidade", e.target.value)} className="w-14 rounded border border-borda bg-superficie px-2 py-1" />
                      </td>
                      <td className="p-1">
                        <input value={l.quantidade} onChange={(e) => mudar(k, "quantidade", e.target.value)} inputMode="decimal" className="w-20 rounded border border-borda bg-superficie px-2 py-1" />
                      </td>
                      <td className="p-1">
                        <input value={l.preco} onChange={(e) => mudar(k, "preco", e.target.value)} inputMode="decimal" className="w-28 rounded border border-borda bg-superficie px-2 py-1" />
                      </td>
                      <td className="p-1">
                        <input value={l.ipi} onChange={(e) => mudar(k, "ipi", e.target.value)} inputMode="decimal" placeholder="3,25" className="w-16 rounded border border-borda bg-superficie px-2 py-1" />
                      </td>
                      <td className={cx("p-1 pt-2 text-right", !ok && "text-perigo")}>{ok ? moeda(i.quantidade * i.preco) : "inválido"}</td>
                      <td className="p-1">
                        <button
                          type="button"
                          aria-label="Tirar item"
                          onClick={() => setLinhas((ls) => ls.filter((_, j) => j !== k))}
                          className="p-1 text-texto-suave hover:text-perigo"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="text-sm">
            <p>
              <b>Soma dos itens:</b> {moeda(soma)}
              {totalDoc !== null ? ` · Total no documento: ${moeda(totalDoc)}` : ""}
            </p>
            {!bate ? (
              <p className="text-alerta">
                A soma não bate com o total do documento (diferença {moeda(soma - totalDoc!)}). Confira os itens antes de criar.
              </p>
            ) : totalDoc !== null ? (
              <p className="text-ok">Soma confere com o total do documento.</p>
            ) : null}
            <p className="text-texto-suave">
              O custo dos itens fica em branco (o lucro só aparece certo depois de informar o custo ao abrir cada item).
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Botao type="button" onClick={criar} disabled={criando || !linhas.length}>
              {criando ? "Criando…" : `Criar orçamento com ${linhas.length} ${linhas.length === 1 ? "item" : "itens"}`}
            </Botao>
            <Botao type="button" variante="secundario" onClick={() => setLido(null)} disabled={criando}>
              Trocar arquivo
            </Botao>
          </div>
        </div>
      )}
      {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
    </Cartao>
  );
}
