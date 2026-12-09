"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { Aviso, Botao, Campo, Cartao, cx } from "@/components/ui";
import { moeda } from "@/lib/formato";
import { acrescimoPnAngolini, bolsasDoItem, ehJuntaDesmontagem, flangesDaPeca, type PnAngolini } from "@mt-saneamento/regras";
import { adicionarItem, buscarItensOrcamento, type OpcaoItem } from "../acoes";
import { ImportarPlanilha } from "./importar-planilha";
import { MontarComIa } from "./montar-ia";
import { TuboFabricado } from "./tubo-fabricado";

type Modo = "TABELA" | "IA" | "TUBO" | "AVULSO" | "PLANILHA";
const MODOS: Array<[Modo, string]> = [
  ["TABELA", "Tabelas/estoque"],
  ["IA", "Montar com IA"],
  ["TUBO", "Tubo fabricado"],
  ["AVULSO", "Item avulso"],
  ["PLANILHA", "Importar planilha"],
];

/** Buscar item (tabelas PAM/Angolini vigentes + estoque) ou lançar avulso; escolher água/esgoto e quantidade. */
export function AdicionarItem({ orcamentoId, modalidade }: { orcamentoId: number; modalidade: "CIF" | "FOB" }) {
  const [termo, setTermo] = useState("");
  const [lista, setLista] = useState<OpcaoItem[]>([]);
  const [escolhido, setEscolhido] = useState<OpcaoItem | null>(null);
  const [aplicacao, setAplicacao] = useState<"ÁGUA" | "ESGOTO">("ÁGUA");
  const [quantidade, setQuantidade] = useState("");
  const [modo, setModo] = useState<Modo>("TABELA");
  const avulso = modo === "AVULSO";
  const [av, setAv] = useState({ descricao: "", unidade: "UN", custo: "", ipi: "3,25" });
  const [msg, setMsg] = useState<{ erro?: string; aviso?: string }>({});
  // Juntas travadas por bolsa, marcadas já ao adicionar (como a aba de vedação do tubo fabricado).
  const [juntas, setJuntas] = useState({ JTI: false, JTE: false });
  // Peça Angolini com flange: a tabela é PN 10; PN 16/25 somam o acréscimo da regra (Victor, 10/12/2026).
  const [pn, setPn] = useState<PnAngolini>(10);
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
    setPn(10);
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
        juntas: temBolsa ? (["JTI", "JTE"] as const).filter((t) => juntas[t]) : [],
        pn: temPn ? pn : undefined,
      });
      setMsg(r);
      if (!r.erro) {
        setEscolhido(null);
        setQuantidade("");
        setAv({ descricao: "", unidade: "UN", custo: "", ipi: "3,25" });
        setJuntas({ JTI: false, JTE: false });
        setPn(10);
      }
    });
  }

  const descricaoAtual = avulso ? av.descricao : (escolhido?.descricao ?? "");
  const temBolsa = descricaoAtual.trim() !== "" && bolsasDoItem(descricaoAtual).length > 0;
  const custo = escolhido ? (aplicacao === "ESGOTO" && escolhido.custoEsgoto !== null ? escolhido.custoEsgoto : escolhido.custoAgua) : null;
  const temPn =
    !avulso && escolhido?.marca === "ANGOLINI" && (ehJuntaDesmontagem(escolhido.descricao) || flangesDaPeca(escolhido.descricao) > 0);
  const regraPn = temPn && pn !== 10 && escolhido ? acrescimoPnAngolini(escolhido.descricao, pn) : null;

  return (
    <Cartao className="mb-3 space-y-3 p-3">
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {MODOS.map(([m, r]) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setModo(m);
              setMsg({});
            }}
            className={cx("shrink-0 rounded-full border px-3 py-1 text-xs font-medium", modo === m ? "border-marca bg-marca text-sobre-marca" : "border-borda")}
          >
            {r}
          </button>
        ))}
      </div>

      {modo === "TUBO" ? <TuboFabricado orcamentoId={orcamentoId} /> : null}
      {modo === "PLANILHA" ? <ImportarPlanilha orcamentoId={orcamentoId} /> : null}
      {modo === "IA" ? <MontarComIa orcamentoId={orcamentoId} /> : null}
      {modo === "TUBO" || modo === "PLANILHA" || modo === "IA" ? null : !avulso ? (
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
            <Campo rotulo="Custo c/ IPI" name="av_custo" inputMode="decimal" value={av.custo} onChange={(e) => setAv({ ...av, custo: e.target.value })} placeholder="em branco = depois" />
            <Campo rotulo="IPI %" name="av_ipi" inputMode="decimal" value={av.ipi} onChange={(e) => setAv({ ...av, ipi: e.target.value })} />
          </div>
        </div>
      )}

      {(modo === "TABELA" && escolhido) || avulso ? (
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

      {modo === "TABELA" && temPn ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-borda px-3 py-2 text-sm">
          <span className="text-xs font-medium text-texto-suave">PN da peça (tabela Angolini é PN 10):</span>
          {([10, 16, 25] as const).map((p) => (
            <label key={p} className="flex items-center gap-1.5">
              <input type="radio" name="pn" checked={pn === p} onChange={() => setPn(p)} className="size-4 accent-marca" />
              PN {p}
            </label>
          ))}
          {regraPn ? (
            <span className="num w-full text-xs">
              {"erro" in regraPn
                ? regraPn.erro
                : `+${regraPn.percentual}% → custo ${moeda(custo === null ? null : Math.round(custo * (1 + regraPn.percentual / 100) * 100) / 100)} · ${regraPn.descricao}`}
            </span>
          ) : null}
        </div>
      ) : null}
      {((modo === "TABELA" && escolhido) || avulso) && temBolsa ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-borda px-3 py-2 text-sm">
          <span className="text-xs font-medium text-texto-suave">Juntas travadas no preço (1 por bolsa, mesmo DN):</span>
          {(["JTI", "JTE"] as const).map((t) => (
            <label key={t} className="flex items-center gap-1.5">
              <input type="checkbox" checked={juntas[t]} onChange={(e) => setJuntas({ ...juntas, [t]: e.target.checked })} className="size-4 accent-marca" />
              {t === "JTI" ? "Interna (JTI)" : "Externa (JTE, DN 300+)"}
            </label>
          ))}
        </div>
      ) : null}
      {modo === "TABELA" || avulso ? (msg.erro ? <Aviso tipo="erro">{msg.erro}</Aviso> : null) : null}
      {msg.aviso ? <Aviso>{msg.aviso}</Aviso> : null}
      {(modo === "TABELA" && escolhido) || avulso ? (
        <Botao type="button" className="w-full" onClick={adicionar} disabled={ocupado || !quantidade}>
          {ocupado ? "Adicionando…" : "Adicionar ao orçamento"}
        </Botao>
      ) : null}
    </Cartao>
  );
}
