"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { Aviso, Botao, Campo, Cartao, cx } from "@/components/ui";
import { moeda } from "@/lib/formato";
import { adicionarItem, buscarItensOrcamento, type OpcaoItem } from "../acoes";

/** Buscar item (tabelas PAM/Angolini vigentes + estoque) ou lançar avulso; escolher água/esgoto e quantidade. */
export function AdicionarItem({ orcamentoId, modalidade }: { orcamentoId: number; modalidade: "CIF" | "FOB" }) {
  const [termo, setTermo] = useState("");
  const [lista, setLista] = useState<OpcaoItem[]>([]);
  const [escolhido, setEscolhido] = useState<OpcaoItem | null>(null);
  const [aplicacao, setAplicacao] = useState<"ÁGUA" | "ESGOTO">("ÁGUA");
  const [quantidade, setQuantidade] = useState("");
  const [avulso, setAvulso] = useState(false);
  const [av, setAv] = useState({ descricao: "", unidade: "UN", custo: "", ipi: "3,25" });
  const [msg, setMsg] = useState<{ erro?: string; aviso?: string }>({});
  const [ocupado, iniciar] = useTransition();
  const qtdRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      if (termo.trim().length < 2) return setLista([]);
      iniciar(async () => setLista(await buscarItensOrcamento(termo, modalidade)));
    }, 300);
    return () => clearTimeout(t);
  }, [termo, modalidade]);

  function escolher(o: OpcaoItem) {
    setEscolhido(o);
    setLista([]);
    setTermo("");
    setMsg({});
    setTimeout(() => qtdRef.current?.focus(), 50);
  }

  function adicionar() {
    iniciar(async () => {
      const r = await adicionarItem({
        orcamentoId,
        chave: avulso ? undefined : escolhido?.chave,
        aplicacao,
        quantidade,
        avulso: avulso ? av : undefined,
      });
      setMsg(r);
      if (!r.erro) {
        setEscolhido(null);
        setQuantidade("");
        setAv({ descricao: "", unidade: "UN", custo: "", ipi: "3,25" });
      }
    });
  }

  const custo = escolhido ? (aplicacao === "ESGOTO" && escolhido.custoEsgoto !== null ? escolhido.custoEsgoto : escolhido.custoAgua) : null;

  return (
    <Cartao className="mb-3 space-y-3 p-3">
      <div className="flex gap-2">
        {(["Tabelas/estoque", "Item avulso"] as const).map((r, i) => (
          <button
            key={r}
            type="button"
            onClick={() => {
              setAvulso(i === 1);
              setMsg({});
            }}
            className={cx("rounded-full border px-3 py-1 text-xs font-medium", avulso === (i === 1) ? "border-marca bg-marca text-sobre-marca" : "border-borda")}
          >
            {r}
          </button>
        ))}
      </div>

      {!avulso ? (
        escolhido ? (
          <div className="rounded-xl bg-superficie-2 p-3">
            <p className="text-sm font-semibold leading-snug">{escolhido.descricao}</p>
            <p className="text-xs text-texto-suave">{escolhido.detalhe}</p>
            <p className="num mt-1 text-xs">
              Custo c/ IPI: <strong>{moeda(custo)}</strong>
              {escolhido.custoEsgoto !== null ? ` (água ${moeda(escolhido.custoAgua)} · esgoto ${moeda(escolhido.custoEsgoto)})` : ""}
            </p>
            <button type="button" onClick={() => setEscolhido(null)} className="mt-1 text-xs font-medium text-marca">
              Trocar item
            </button>
          </div>
        ) : (
          <div>
            <label className="relative block">
              <span className="sr-only">Buscar item</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-texto-suave" aria-hidden />
              <input
                type="search"
                value={termo}
                onChange={(e) => setTermo(e.target.value)}
                placeholder={`Buscar item (PAM ${modalidade}, Angolini, estoque)`}
                className={cx("min-h-12 w-full rounded-xl border border-borda bg-superficie pl-10 pr-3 text-base outline-none focus:border-marca", ocupado && "opacity-70")}
              />
            </label>
            {lista.length ? (
              <ul className="mt-2 max-h-80 divide-y divide-borda overflow-y-auto rounded-xl border border-borda bg-superficie">
                {lista.map((o) => (
                  <li key={o.chave}>
                    <button type="button" onClick={() => escolher(o)} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-superficie-2">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{o.descricao}</span>
                        <span className="block truncate text-xs text-texto-suave">{o.detalhe}</span>
                      </span>
                      <span className="num text-xs font-semibold">{moeda(o.custoAgua)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : termo.trim().length >= 2 && !ocupado ? (
              <p className="mt-2 text-sm text-texto-suave">Nada encontrado. Use “Item avulso”.</p>
            ) : null}
          </div>
        )
      ) : (
        <div className="space-y-3">
          <Campo rotulo="Descrição (como sai na proposta)" name="av_desc" value={av.descricao} onChange={(e) => setAv({ ...av, descricao: e.target.value })} />
          <div className="grid grid-cols-3 gap-2">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Unidade</span>
              <select value={av.unidade} onChange={(e) => setAv({ ...av, unidade: e.target.value })} className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-2">
                <option>UN</option>
                <option>M</option>
                <option>MM</option>
              </select>
            </label>
            <Campo rotulo="Custo c/ IPI" name="av_custo" inputMode="decimal" value={av.custo} onChange={(e) => setAv({ ...av, custo: e.target.value })} placeholder="0,00" />
            <Campo rotulo="IPI %" name="av_ipi" inputMode="decimal" value={av.ipi} onChange={(e) => setAv({ ...av, ipi: e.target.value })} />
          </div>
        </div>
      )}

      {avulso || escolhido ? (
        <div className="grid grid-cols-[1fr_1fr] gap-2">
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Aplicação</span>
            <select value={aplicacao} onChange={(e) => setAplicacao(e.target.value as "ÁGUA" | "ESGOTO")} className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-2">
              <option value="ÁGUA">Água</option>
              <option value="ESGOTO">Esgoto</option>
            </select>
          </label>
          <Campo
            ref={qtdRef}
            rotulo={`Quantidade (${avulso ? av.unidade : escolhido?.unidade})`}
            name="qtd"
            inputMode="decimal"
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                adicionar();
              }
            }}
          />
        </div>
      ) : null}

      {msg.erro ? <Aviso tipo="erro">{msg.erro}</Aviso> : null}
      {msg.aviso ? <Aviso>{msg.aviso}</Aviso> : null}
      {avulso || escolhido ? (
        <Botao type="button" className="w-full" onClick={adicionar} disabled={ocupado || !quantidade}>
          {ocupado ? "Adicionando…" : "Adicionar ao orçamento"}
        </Botao>
      ) : null}
    </Cartao>
  );
}
