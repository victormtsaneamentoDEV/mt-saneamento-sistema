"use client";

import { useState, useTransition } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { bolsasDoItem, composicaoItem, desmembrarIpi, formatarMultiplicador, OPCOES_DESCONTO, totalItem, type ConfigResultado, type OpcoesComposicao } from "@mt-saneamento/regras";
import { useAvisar, useConfirmar } from "@/components/feedback";
import { Aviso, Botao, Cartao, cx } from "@/components/ui";
import { moeda, qtd } from "@/lib/formato";
import type { ItemOrcamento } from "@/lib/orcamentos";
import { ajustarPrecoItem, alternarArredondar, alternarEsconderIpi, alternarJunta, atualizarItem, descontoParaTodos, voltarPrecoItem, entregaParaTodos, multiplicadorParaTodos, removerItem, soltarPrecoFixo } from "../acoes";
import { plural } from "@/lib/plural";

const br = (n: number) => String(n).replace(".", ",");
/** 0,03 → "3" (a lista de desconto trabalha em % inteiro). */
const pct = (d: number) => String(Math.round(d * 100));

function SelectDesconto({ valor, onChange, className, id }: { valor: string; onChange: (v: string) => void; className?: string; id?: string }) {
  return (
    <select id={id} value={valor} onChange={(e) => onChange(e.target.value)} className={className}>
      {OPCOES_DESCONTO.map((d) => (
        <option key={d} value={pct(d)}>
          {d === 0 ? "Sem desconto" : `${pct(d)}%`}
        </option>
      ))}
    </select>
  );
}

/** Multiplicador sobre o custo (Victor, 11/12/2026: "1,67 = ÷ 0,6"): preço ≈ custo × este número. O banco guarda
 *  multiplicador × (1 − encargos) por baixo; a tela mostra e recebe sempre o número sobre o custo. */
export function multSobreCusto(i: { multiplicador: number | string; encargos: number | string; aliquota_ipi: number | string | null }): number {
  // Sobre o custo COM IPI (Victor, 11/12/2026: "11,70 + 6,5% × 1,75 = 21,81"): preço c/ IPI ≈ custo c/ IPI × número.
  return Math.round((Number(i.multiplicador) / (1 - Number(i.encargos))) * 1e8) / 1e8;
}

export type Composicao = OpcoesComposicao & { cfg: ConfigResultado };

function LinhaItem({
  i,
  editavel,
  n,
  composicao,
  juntas,
  paiN,
  disponivel,
}: {
  i: ItemOrcamento;
  /** Disponível no estoque (saldo − reservado), undefined = item não ligado a produto do estoque. */
  disponivel?: number;
  editavel: boolean;
  n: number;
  composicao: Composicao | null;
  /** Item com bolsa JGS: quais juntas travadas já estão no orçamento (null = sem a opção). */
  juntas: { JTI: boolean; JTE: boolean } | null;
  /** Linha de junta: número do item da bolsa. */
  paiN: number | null;
}) {
  const inicial = {
    quantidade: br(Number(i.quantidade)),
    multiplicador: formatarMultiplicador(multSobreCusto(i)),
    desconto: pct(Number(i.desconto)),
    aplicacao: i.aplicacao as "ÁGUA" | "ESGOTO",
    entrega: i.entrega ?? "",
    material: i.material,
    descricao: i.descricao,
    // Item avulso: custo editável (pode ter entrado sem valor — Victor, 09/12/2026).
    ...(i.origem === "AVULSO" ? { custo: Number(i.custo_com_ipi) > 0 ? br(Number(i.custo_com_ipi)) : "" } : {}),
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
  const custoReal = Number(i.custo_com_ipi) + Number(i.custo_jti ?? 0) + Number(i.custo_jte ?? 0);
  const semValor = custoReal <= 0;
  const margem = semValor ? 0 : (preco / custoReal - 1) * 100;
  // "Editar valor" do item (Victor, 25/11/2026): digita o valor unitário c/ IPI; só o multiplicador muda.
  const [valor, setValor] = useState(preco.toLocaleString("pt-BR", { minimumFractionDigits: 2 }));
  const valorLido = (() => {
    let t = valor.replace(/R\$|\s/g, "");
    if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
    const x = Number(t);
    if (!Number.isFinite(x) || x <= 0) return null;
    return i.sem_arredondar ? Math.round(x * 100) / 100 : Math.ceil(x - 1e-9);
  })();
  const valorMudou = valorLido !== null && valorLido !== preco;
  const contaNova =
    valorMudou && composicao
      ? composicaoItem({ descricao: i.descricao, custoComIpi: custoReal, precoComIpi: valorLido, aliquotaIpi: Number(i.aliquota_ipi) }, composicao, composicao.cfg)
      : null;
  const editado = i.multiplicador_antes_ajuste !== null;

  return (
    <div className="p-3">
      <button type="button" onClick={() => setAberto(!aberto)} className="flex w-full items-start gap-3 text-left" disabled={!editavel && false}>
        <span className="num mt-0.5 w-5 shrink-0 text-xs text-texto-suave">{n}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium leading-snug">
            {i.descricao}
            {i.preco_fixo !== null ? <span className="ml-1.5 rounded bg-marca-suave px-1.5 text-[10.5px] font-bold text-marca">PREÇO DO DOCUMENTO</span> : null}
            {semValor ? <span className="ml-1.5 rounded bg-alerta-fundo px-1.5 text-[10.5px] font-bold text-alerta">SEM VALOR — informe o custo</span> : null}
          </span>
          {/* Linha enxuta (Victor, 27/11/2026): descrição, qtd × preço e total; o resto ao tocar. */}
          <span className="num block text-xs text-texto-suave">
            {qtd(Number(i.quantidade))} {i.unidade} × {moeda(preco)}
            {paiN ? <span className="font-semibold text-marca"> · p/ item {paiN}</span> : null}
            {juntas && (juntas.JTI || juntas.JTE) ? (
              <span className="ml-1 rounded bg-marca-suave px-1 text-[10.5px] font-bold text-marca">{[juntas.JTI && "JTI", juntas.JTE && "JTE"].filter(Boolean).join(" + ")}</span>
            ) : null}
            {Number(i.desconto) > 0 ? <span className="font-semibold text-alerta"> · −{pct(Number(i.desconto))}%</span> : null}
          </span>
          {/* Estoque disponível ao lado do item (Victor, 09/12/2026). */}
          {disponivel !== undefined ? (
            <span
              className={cx(
                "num block text-xs font-semibold",
                disponivel <= 0 ? "text-perigo" : disponivel < Number(i.quantidade) ? "text-alerta" : "text-ok",
              )}
            >
              Estoque: {disponivel <= 0 ? "sem saldo" : `${qtd(disponivel)} ${i.unidade} disponível`}
              {disponivel > 0 && disponivel < Number(i.quantidade) ? ` (faltam ${qtd(Number(i.quantidade) - disponivel)})` : ""}
            </span>
          ) : i.origem === "ESTOQUE" || i.origem === "TABELA" ? (
            <span className="block text-xs text-texto-suave">Estoque: não encontrado</span>
          ) : null}
        </span>
        <span className="num text-sm font-bold">{moeda(totalItem(preco, Number(i.quantidade)))}</span>
      </button>

      {aberto ? (
        <div className="mt-2 space-y-0.5 rounded-xl border border-dashed border-borda px-3 py-2">
          <span className="block text-xs text-texto-suave">
            {[i.marca ?? (i.origem === "FABRICADO" ? "tubo fabricado" : i.origem.toLowerCase()), i.codigo_fornecedor && `cód. ${i.codigo_fornecedor}`, i.material, i.aplicacao.toLowerCase()].filter(Boolean).join(" · ")}
            {paiN ? <span className="font-semibold text-marca"> · p/ item {paiN}</span> : null}
            {juntas && (juntas.JTI || juntas.JTE) ? <span className="font-semibold text-marca"> · c/ {[juntas.JTI && "JTI", juntas.JTE && "JTE"].filter(Boolean).join(" e ")}</span> : null}
          </span>
          <span className="num block text-xs text-texto-suave">
            s/IPI {moeda(precoSemIpi)} · IPI {moeda(ipiUnitario)}
          </span>
          {composicao ? <ContaItem i={i} c={composicao} /> : null}
          <span className="num block text-xs">
            custo c/ IPI {moeda(Number(i.custo_com_ipi))} × {formatarMultiplicador(multSobreCusto(i))}
            {Number(i.desconto) > 0 ? <span className="font-semibold text-alerta"> − {pct(Number(i.desconto))}%</span> : null}
            <span className={cx("ml-1 font-semibold", margem < 0 ? "text-perigo" : margem < 30 ? "text-alerta" : "text-ok")}>
              ({margem.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%)
            </span>
            {i.entrega ? ` · entrega ${/^\d/.test(i.entrega) ? `${i.entrega} dias` : i.entrega.toLowerCase()}` : ""}
          </span>
        </div>
      ) : null}

      {aberto && editavel ? (
        <div className="mt-3 space-y-2 rounded-xl bg-superficie-2 p-3">
          <div className="flex flex-wrap items-end gap-2">
            <label className="block text-xs font-medium">
              Valor unitário c/ IPI (R$)
              <input
                aria-label="Valor unitário com IPI"
                inputMode="decimal"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                className="num mt-1 min-h-10 w-36 rounded-lg border border-borda bg-superficie px-2 text-right font-semibold"
              />
            </label>
            <button
              type="button"
              disabled={!valorMudou || ocupado}
              onClick={async () => {
                if (valorLido === null) return;
                if (valorLido < custoReal) return setErro(`Abaixo do custo (${moeda(custoReal)}).`);
                if (i.preco_fixo !== null) {
                  iniciar(async () => {
                    const r = await ajustarPrecoItem(i.id, valor);
                    setErro(r.erro ?? null);
                    if (r.ok) avisar(r.ok);
                  });
                  return;
                }
                const ok = await confirmar({
                  titulo: `Mudar o valor do item para ${moeda(valorLido)}?`,
                  texto: `Era ${moeda(preco)}. Só o multiplicador deste item muda; custo, desconto e impostos ficam.${contaNova ? ` Lucro líquido do item: ${(contaNova.percentual * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%.` : ""}`,
                  botao: "Aplicar valor",
                });
                if (!ok) return;
                iniciar(async () => {
                  const r = await ajustarPrecoItem(i.id, valor);
                  setErro(r.erro ?? null);
                  if (r.ok) avisar(r.ok);
                });
              }}
              className="min-h-10 rounded-lg bg-marca px-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              Aplicar valor
            </button>
            {i.preco_fixo !== null ? (
              <button
                type="button"
                disabled={ocupado || semValor}
                title={semValor ? "Informe o custo do item antes" : undefined}
                onClick={async () => {
                  const ok = await confirmar({
                    titulo: "Usar a conta do sistema neste item?",
                    texto: "O preço deixa de ser o do documento importado e passa a ser calculado pelo custo e pela margem do orçamento.",
                    botao: "Usar a conta do sistema",
                  });
                  if (!ok) return;
                  iniciar(async () => {
                    const r = await soltarPrecoFixo(i.id);
                    setErro(r.erro ?? null);
                    if (r.ok) avisar(r.ok);
                  });
                }}
                className="flex min-h-10 items-center gap-1 rounded-lg border border-borda bg-superficie px-3 text-sm font-medium text-texto-suave disabled:opacity-50"
              >
                Usar a conta do sistema
              </button>
            ) : null}
            {editado ? (
              <button
                type="button"
                disabled={ocupado}
                onClick={() =>
                  iniciar(async () => {
                    const r = await voltarPrecoItem(i.id);
                    setErro(r.erro ?? null);
                    if (r.ok) avisar(r.ok);
                  })
                }
                className="flex min-h-10 items-center gap-1 rounded-lg border border-borda bg-superficie px-3 text-sm font-medium text-texto-suave disabled:opacity-50"
              >
                <RotateCcw className="size-3.5" aria-hidden /> Voltar ao começo
              </button>
            ) : null}
          </div>
          {contaNova ? (
            <p className={cx("text-xs font-semibold", contaNova.lucro < 0 ? "text-perigo" : contaNova.percentual < composicao!.cfg.meta_lucro ? "text-alerta" : "text-ok")}>
              Lucro líquido do item: {(contaNova.percentual * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% ({moeda(contaNova.lucro)} por {i.unidade})
              {contaNova.lucro < 0 ? " — prejuízo" : ""}
              <span className="block font-normal text-texto-suave">
                frete {moeda(contaNova.frete)} · despesas {moeda(contaNova.despesas)} · lucro {moeda(contaNova.lucro)}
                {contaNova.fator < 1 ? " (frete e despesas cheios; o desconto saiu do lucro)" : ""}
              </span>
            </p>
          ) : valorMudou && !semValor ? (
            <p className="text-xs text-texto-suave">Margem sobre o custo: {((valorLido! / custoReal - 1) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</p>
          ) : null}
          {/* Arredondamento do preço (Victor, 11/12/2026): marcado = preço com centavos, sem subir para o real inteiro. */}
          <label className="flex items-center gap-2 rounded-lg border border-borda bg-superficie px-3 py-2 text-sm">
            <input
              type="checkbox"
              checked={i.sem_arredondar}
              disabled={ocupado}
              onChange={(e) => {
                const marcar = e.target.checked;
                iniciar(async () => {
                  const r = await alternarArredondar(i.id, marcar);
                  setErro(r.erro ?? null);
                  if (r.ok) avisar(r.ok);
                });
              }}
              className="size-4 accent-marca"
            />
            Não arredondar o preço (manter os centavos)
          </label>
          {/* Esconder IPI (Victor, 16/12/2026): tubo que sai direto da PAM; só some do PDF, o preço não muda. */}
          {/^(TUBO|TOCO)/i.test(i.descricao) ? (
            <label className="flex items-center gap-2 rounded-lg border border-borda bg-superficie px-3 py-2 text-sm">
              <input
                type="checkbox"
                checked={i.esconder_ipi}
                disabled={ocupado}
                onChange={(e) => {
                  const marcar = e.target.checked;
                  iniciar(async () => {
                    const r = await alternarEsconderIpi(i.id, marcar);
                    setErro(r.erro ?? null);
                    if (r.ok) avisar(r.ok);
                  });
                }}
                className="size-4 accent-marca"
              />
              Esconder o IPI na proposta (sai direto da PAM)
            </label>
          ) : null}
          {juntas ? (
            // Junta travada por bolsa (Victor, 26/11/2026): marca e o sistema põe a junta do mesmo DN logo abaixo.
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-borda bg-superficie px-3 py-2 text-sm">
              <span className="text-xs font-medium text-texto-suave">Juntas travadas no preço do item (1 por bolsa):</span>
              {(["JTI", "JTE"] as const).map((t) => (
                <label key={t} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={juntas[t]}
                    disabled={ocupado}
                    onChange={(e) => {
                      const marcar = e.target.checked;
                      iniciar(async () => {
                        const r = await alternarJunta(i.id, t, marcar);
                        setErro(r.erro ?? null);
                        if (r.ok) avisar(r.ok);
                      });
                    }}
                    className="size-4 accent-marca"
                  />
                  {t === "JTI" ? "Interna (JTI)" : "Externa (JTE, DN 300+)"}
                </label>
              ))}
            </div>
          ) : null}
          <label className="block text-xs font-medium">
            Descrição na proposta
            <input value={v.descricao} onChange={(e) => setV({ ...v, descricao: e.target.value })} className="mt-1 min-h-10 w-full rounded-lg border border-borda bg-superficie px-2 text-sm" />
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
            {"custo" in v ? (
              <label className="block text-xs font-medium">
                Custo c/ IPI (R$)
                <input inputMode="decimal" value={v.custo} placeholder="0,00" onChange={(e) => setV({ ...v, custo: e.target.value })} className="num mt-1 min-h-10 w-full rounded-lg border border-borda bg-superficie px-2 text-right" />
              </label>
            ) : null}
            <label className="block text-xs font-medium">
              Quantidade ({i.unidade})
              <input inputMode="decimal" value={v.quantidade} onChange={(e) => setV({ ...v, quantidade: e.target.value })} className="num mt-1 min-h-10 w-full rounded-lg border border-borda bg-superficie px-2 text-right" />
            </label>
            <label className="block text-xs font-medium">
              Multiplicador
              <input inputMode="decimal" value={v.multiplicador} onChange={(e) => setV({ ...v, multiplicador: e.target.value })} className="num mt-1 min-h-10 w-full rounded-lg border border-borda bg-superficie px-2 text-right" />
            </label>
            <label className="block text-xs font-medium">
              Desconto (máx. 5%)
              <SelectDesconto
                valor={v.desconto}
                onChange={(d) => setV({ ...v, desconto: d })}
                className="mt-1 min-h-10 w-full rounded-lg border border-borda bg-superficie px-2 text-sm"
              />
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

export function ListaItens({
  itens,
  editavel,
  orcamentoId,
  multiplicador,
  composicao = null,
  estoque = {},
}: {
  itens: ItemOrcamento[];
  /** Disponível no estoque por item (id do item → quantidade). */
  estoque?: Record<number, number>;
  editavel: boolean;
  orcamentoId: number;
  multiplicador: number;
  /** Quando impostos, frete, despesas e lucro estão somados no preço: mostra a conta aberta de cada item. */
  composicao?: Composicao | null;
}) {
  const [entrega, setEntrega] = useState("");
  const [multTodos, setMultTodos] = useState(formatarMultiplicador(multiplicador));
  const [descTodos, setDescTodos] = useState("0");
  const avisar = useAvisar();
  const confirmar = useConfirmar();
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  if (!itens.length) return <p className="rounded-[10px] border border-dashed border-borda p-6 text-center text-sm text-texto-suave">Nenhum item ainda.</p>;
  return (
    <>
      <Cartao className="divide-y divide-borda">
        {itens.map((i, k) => (
          <LinhaItem
            key={`${i.id}-${i.desconto}-${i.multiplicador}-${i.preco_com_ipi}-${i.quantidade}-${i.aplicacao}-${i.entrega}-${i.material}-${i.descricao}`}
            i={i}
            editavel={editavel}
            n={k + 1}
            composicao={composicao}
            juntas={
              !i.junta_de_item_id && bolsasDoItem(i.descricao).length
                ? { JTI: i.custo_jti !== null, JTE: i.custo_jte !== null }
                : null
            }
            disponivel={estoque[i.id]}
            paiN={i.junta_de_item_id ? itens.findIndex((j) => j.id === i.junta_de_item_id) + 1 || null : null}
          />
        ))}
      </Cartao>
      <datalist id="materiais">
        <option value="FFD" />
        <option value="FF" />
        <option value="AÇO" />
        <option value="BOR" />
        <option value="PVC" />
      </datalist>
      <datalist id="entregas">
        <option value="IMEDIATO" />
        <option value="10" />
        <option value="15" />
        <option value="30" />
      </datalist>
      {editavel ? (
        // Ações em massa num menu (Victor, 27/11/2026: tela mais limpa).
        <details className="mt-2 rounded-xl border border-borda bg-superficie px-3 py-2">
          <summary className="cursor-pointer text-sm font-semibold text-marca">⋯ Ações em todos os itens</summary>
          <div className="pb-1">
      {true ? (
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
      {true ? (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <label htmlFor="mult-todos" className="text-texto-suave">
            Multiplicador para todos:
          </label>
          <input
            id="mult-todos"
            inputMode="decimal"
            value={multTodos}
            onChange={(e) => setMultTodos(e.target.value)}
            list="multiplicadores"
            className="num min-h-9 w-20 rounded-lg border border-borda bg-superficie px-2 text-right"
          />
          <button
            type="button"
            disabled={ocupado}
            onClick={async () => {
              // Itens com multiplicador diferente do digitado (ex.: × 1,45 negociado) vão mudar: pergunta antes.
              const novo = Number(multTodos.replace(",", "."));
              const diferentes = itens.filter((i) => Math.abs(multSobreCusto(i) - novo) > 0.00005).length;
              if (
                diferentes &&
                !(await confirmar({
                  titulo: `Trocar o multiplicador de ${plural(diferentes, "item", "itens")} para ${multTodos}?`,
                  texto:
                    "Os preços negociados item a item vão mudar (anéis e parafusos mantêm × 2). Para só dar desconto, use \"Aplicar desconto\": ele mantém o multiplicador de cada item.",
                  botao: "Trocar multiplicador",
                }))
              )
                return;
              iniciar(async () => {
                const r = await multiplicadorParaTodos(orcamentoId, multTodos);
                setErro(r.erro ?? null);
                if (r.ok) avisar(r.ok);
              });
            }}
            className="rounded-lg border border-borda bg-superficie px-3 py-1.5 font-medium disabled:opacity-50"
          >
            Aplicar multiplicador
          </button>
          <datalist id="multiplicadores">
            <option value="1,5" />
            <option value="1,45" />
            <option value="1,4" />
            <option value="1,35" />
          </datalist>
        </div>
      ) : null}
      {true ? (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <label htmlFor="desc-todos" className="text-texto-suave">
            Desconto para todos:
          </label>
          <SelectDesconto id="desc-todos" valor={descTodos} onChange={setDescTodos} className="min-h-9 rounded-lg border border-borda bg-superficie px-2" />
          <button
            type="button"
            disabled={ocupado}
            onClick={() =>
              iniciar(async () => {
                const r = await descontoParaTodos(orcamentoId, descTodos);
                setErro(r.erro ?? null);
                if (r.ok) avisar(r.ok);
              })
            }
            className="rounded-lg border border-borda bg-superficie px-3 py-1.5 font-medium disabled:opacity-50"
          >
            Aplicar desconto
          </button>
          <span className="text-xs text-texto-suave">cada item mantém o seu multiplicador</span>
        </div>
      ) : null}
          </div>
        </details>
      ) : null}
    </>
  );
}

/** "custo + impostos + frete + despesas + comissão + lucro = preço" (por unidade). */
function ContaItem({ i, c }: { i: ItemOrcamento; c: Composicao }) {
  const k = composicaoItem({ descricao: i.descricao, custoComIpi: Number(i.custo_com_ipi) + Number(i.custo_jti ?? 0) + Number(i.custo_jte ?? 0), precoComIpi: Number(i.preco_com_ipi), aliquotaIpi: Number(i.aliquota_ipi) }, c, c.cfg);
  const partes: Array<[string, number]> = [
    ["custo", k.custo],
    ["impostos", k.impostos],
    ["frete", k.frete],
    ["despesas", k.despesas],
    ["comissão", k.comissao],
    ["DIFAL", k.difal],
  ];
  return (
    <span className="num block text-xs text-texto-suave">
      {partes
        .filter(([, v]) => v > 0)
        .map(([r, v]) => `${r} ${moeda(v)}`)
        .join(" + ")}{" "}
      + <span className={cx("font-semibold", k.lucro < 0 ? "text-perigo" : k.percentual < c.cfg.meta_lucro - 0.0005 ? "text-alerta" : "text-ok")}>
        lucro {moeda(k.lucro)} ({(k.percentual * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%)
      </span>{" "}
      = <strong className="text-texto">{moeda(Number(i.preco_com_ipi))}</strong>
    </span>
  );
}
