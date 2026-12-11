import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { lerConfigResultado, nomeRegistroOrcamento, numeroExibido } from "@mt-saneamento/regras";
import { Abas, Aviso, Cartao, Titulo, cx } from "@/components/ui";
import { moeda } from "@/lib/formato";
import { carregarOrcamento, COR_STATUS, NOME_STATUS } from "@/lib/orcamentos";
import { calcularLinhas, nomeArquivo, montarDadosPropostaSeguro } from "./util";
import { veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { AcoesOrcamento, BaixarPdf } from "./acoes-ui";
import { AdicionarItem } from "./adicionar";
import { Cabecalho } from "./cabecalho";
import { ListaItens } from "./itens";
import { QuadroResultado } from "./resultado";
import { TotalEditavel } from "./ajustar-total";
import { MargemEditavel } from "./margem-editavel";
import { lerMeta } from "@/lib/meta";
import { opcoesDoOrcamento, resultadoDoOrcamento } from "@/lib/resultado-orcamento";

export const dynamic = "force-dynamic";
// "Montar com IA" (ação deste orçamento) pode levar 1–2 minutos num pedido grande.
export const maxDuration = 300;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: `Orçamento ${(await params).id}` };
}

type Aba = "itens" | "cliente" | "resultado" | "versoes";

export default async function Orcamento({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ aba?: string }> }) {
  const id = Number((await params).id);
  const abaPedida = (await searchParams).aba;
  const aba: Aba = abaPedida === "cliente" || abaPedida === "resultado" || abaPedida === "versoes" ? abaPedida : "itens";
  const s = await exigirSessaoAtiva();
  if (!veCusto(s.papel)) redirect("/");
  const dados = await carregarOrcamento(id);
  const supabase = await clienteServidor();
  const [{ data: pedido }, { data: cfgs }, { data: estoqueItens }] = await Promise.all([
    supabase.from("pedidos").select("id, numero").eq("orcamento_id", id).maybeSingle(),
    supabase.from("configuracoes").select("chave, valor").in("chave", ["resultado_liquido", "meta_mensal"]),
    // Disponível no estoque ao lado de cada item (Victor, 09/12/2026).
    supabase.rpc("estoque_itens_orcamento", { orc: id }),
  ]);
  if (!dados) notFound();
  const { orc, itens, vendedor, versoes } = dados;
  // Vendedor só mexe no próprio orçamento (vê os outros); Gerente e Admin mexem em todos — mesma regra do banco.
  const dono = s.papel === "admin" || s.papel === "gerente" || (s.papel === "vendas" && orc.vendedor_id === s.usuarioId);
  const editavel = dono && orc.atual && (orc.status === "RASCUNHO" || orc.status === "ENVIADO");
  const proposta = montarDadosPropostaSeguro(orc, itens, vendedor);
  const { total } = calcularLinhas(proposta.itens);
  // Juntas JTI/JTE entram no custo pelo valor delas (são custo real da MT).
  const juntasItem = (i: (typeof itens)[number]) => Number(i.custo_jti ?? 0) + Number(i.custo_jte ?? 0);
  const custoTotal = itens.reduce((a, i) => a + (Number(i.custo_com_ipi) + juntasItem(i)) * Number(i.quantidade), 0);
  const registro = nomeRegistroOrcamento(orc.cliente_nome || "SEM CLIENTE", new Date(`${orc.emitido_em}T12:00:00Z`));

  const margemTotal = custoTotal > 0 ? ((total - custoTotal) / custoTotal) * 100 : null;
  // Resultado líquido: impostos, frete (só CIF), despesas e DIFAL sobre a nota (Marco e Victor, 13/11/2026).
  const cfgResultado = lerConfigResultado(cfgs?.find((c) => c.chave === "resultado_liquido")?.valor);
  // Meta do mês (Victor, 09/12/2026): só Admin/Gerente veem quanto este orçamento põe ou tira da "gordura" do mês.
  const meta = lerMeta(cfgs?.find((c) => c.chave === "meta_mensal")?.valor);
  const opcoesResultado = opcoesDoOrcamento(orc, itens);
  const resultado = resultadoDoOrcamento(orc, itens, cfgResultado);
  const difal = Number(opcoesResultado.difal);
  const veMeta = meta.ativa && (s.papel === "admin" || s.papel === "gerente") && itens.length > 0;
  // Meta de lucro do orçamento: 20% só a partir do início da meta (2027-01); antes, a do preço (10%) — Victor, 09/12/2026.
  const metaLucro = new Date().toISOString().slice(0, 7) >= meta.inicio ? meta.lucro : cfgResultado.meta_lucro;
  const sobraMeta = resultado.lucro - metaLucro * resultado.nota;
  // Para a prévia do lucro no "Editar total".
  const itensPrevia = itens.map((i) => ({
    id: i.id,
    descricao: i.descricao,
    quantidade: Number(i.quantidade),
    custoComIpi: Number(i.custo_com_ipi),
    multiplicador: Number(i.multiplicador),
    desconto: Number(i.desconto),
    encargos: Number(i.encargos),
    extra: juntasItem(i),
    semArredondar: i.sem_arredondar,
    aliquotaIpi: Number(i.aliquota_ipi),
  }));
  return (
    <>
      <Titulo voltar="/orcamentos">
        Nº {numeroExibido(orc.numero, orc.numero_proposta)}
      </Titulo>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className={cx("rounded-full px-2.5 py-1 text-xs font-semibold", COR_STATUS[orc.status])}>{NOME_STATUS[orc.status]}</span>
        <span className="min-w-0 truncate text-sm text-texto-suave">
          <b className="font-semibold text-texto">{orc.cliente_nome || registro}</b>
          {[orc.entrega_cidade && `${orc.entrega_cidade}${orc.entrega_uf ? `/${orc.entrega_uf}` : ""}`, orc.frete?.split(",")[0], orc.condicao_pagamento, vendedor.nome].filter(Boolean).map((x) => ` · ${x}`).join("")}
        </span>
      </div>

      {!dono && s.papel === "vendas" ? (
        <div className="mb-4">
          <Aviso>Orçamento de {vendedor.nome}: você pode ver e baixar o PDF; só {vendedor.nome}, o Gerente e o Admin alteram.</Aviso>
        </div>
      ) : null}

      {!orc.atual ? (
        <div className="mb-4">
          <Aviso>Esta é uma versão antiga (histórico). A atual é a v{versoes.find((v) => v.atual)?.versao}.</Aviso>
        </div>
      ) : null}

      {(orc.impostos_removidos ?? []).length ? (
        // Aviso para ninguém mandar proposta sem imposto sem perceber (27/11/2026).
        <div className="mb-3 rounded-[10px] border border-alerta/40 bg-alerta-fundo px-4 py-3 text-sm font-semibold text-alerta">
          Sem {(orc.impostos_removidos ?? []).map((k) => (k === "IRPJ_CSLL" ? "IRPJ + CSLL" : k)).join(", ")} nesta proposta
        </div>
      ) : null}
      {/* Topo enxuto (Victor, 27/11/2026): só Total e Lucro líquido; o resto na aba Resultado. */}
      <div className="mb-4 grid grid-cols-2 gap-3">
        <Cartao className="p-4 md:px-[18px]">
          <p className="text-[13px] text-texto-suave">Total (c/ IPI)</p>
          <TotalEditavel orcamentoId={orc.id} total={total} custo={Math.round(custoTotal * 100) / 100} editavel={editavel && itens.length > 0} editado={itens.some((i) => i.multiplicador_antes_ajuste !== null)} previa={{ itens: itensPrevia, opcoes: opcoesResultado, cfg: cfgResultado }} />
        </Cartao>
        <Cartao className="p-4 md:px-[18px]">
          <p className="text-[13px] text-texto-suave">Lucro líquido</p>
          <p className={cx("num text-2xl font-bold tracking-tight", !itens.length ? "text-texto-suave" : resultado.situacao === "prejuizo" ? "text-perigo" : resultado.situacao === "abaixo" ? "text-alerta" : "text-ok")}>
            {itens.length ? `${(resultado.percentual * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%` : "—"}
          </p>
          {veMeta ? (
            <p className={cx("num text-xs font-semibold", sobraMeta >= 0 ? "text-ok" : "text-alerta")}>
              {sobraMeta >= 0 ? `+${moeda(sobraMeta)} acima` : `${moeda(-sobraMeta)} abaixo`} da meta de {(metaLucro * 100).toLocaleString("pt-BR")}%
            </p>
          ) : null}
          <Link href={`/orcamentos/${orc.id}?aba=resultado`} className="text-xs font-medium text-marca">
            Ver conta
          </Link>
        </Cartao>
      </div>

      <Abas
        rotulo="Seções do orçamento"
        itens={([
          ["itens", `Itens (${itens.length})`],
          ["cliente", "Cliente e condições"],
          ["resultado", "Resultado"],
          ["versoes", `Versões (${versoes.length})`],
        ] as const).map(([k, r]) => ({
          href: k === "itens" ? `/orcamentos/${orc.id}` : `/orcamentos/${orc.id}?aba=${k}`,
          rotulo: r,
          ativa: aba === k,
        }))}
      />

      {aba === "resultado" ? (
        <div className="mb-4 space-y-3">
          <Cartao className="grid grid-cols-2 gap-3 p-4 md:px-[18px]">
            <div>
              <p className="text-[13px] text-texto-suave">Custo</p>
              <p className="num text-xl font-bold">{moeda(Math.round(custoTotal * 100) / 100)}</p>
            </div>
            <MargemEditavel
              orcamentoId={orc.id}
              margemTotal={margemTotal}
              margemCusto={orc.margem_por_grupo && orc.margem_custo !== null ? Number(orc.margem_custo) : null}
              editavel={editavel && orc.encargos_no_preco}
              editado={itens.some((i) => i.multiplicador_antes_ajuste !== null)}
            />
          </Cartao>
          {itens.length ? <QuadroResultado r={resultado} difal={difal} uf={orc.entrega_uf} meta={cfgResultado.meta_lucro} encargosNoPreco={orc.encargos_no_preco} contribuinte={orc.cliente_contribuinte} /> : null}
        </div>
      ) : null}


      {aba === "itens" ? (
        <>
      {editavel ? <AdicionarItem orcamentoId={orc.id} modalidade={orc.modalidade_custo} /> : null}
      <ListaItens
        itens={itens}
        estoque={Object.fromEntries((estoqueItens ?? []).map((e) => [e.item_id, Number(e.disponivel)]))}
        editavel={editavel}
        orcamentoId={orc.id}
        multiplicador={Number(orc.multiplicador)}
        composicao={
          orc.encargos_no_preco
            ? {
                cif: /^\s*CIF/i.test(orc.frete ?? ""),
                difal,
                comissao: Number(orc.comissao),
                contribuinte: orc.cliente_contribuinte,
                uf: orc.entrega_uf,
                fretePct: orc.frete_pct === null ? null : Number(orc.frete_pct),
                despesasPct: orc.despesas_pct === null ? null : Number(orc.despesas_pct),
                removidos: orc.impostos_removidos ?? [],
                cfg: cfgResultado,
              }
            : null
        }
      />
        </>
      ) : null}

      {aba === "cliente" ? <Cabecalho key={`${orc.margem_por_grupo}-${orc.margem_custo}`} orc={orc} editavel={editavel} representantes={dados.representantes} /> : null}

      {aba === "versoes" ? (
        <>
          <Cartao className="divide-y divide-borda">
            {versoes.map((v) => (
              <Link key={v.id} href={`/orcamentos/${v.id}`} className={cx("flex items-center justify-between px-4 py-2.5 text-sm hover:bg-superficie-2", v.id === orc.id && "font-semibold")}>
                <span>
                  v{v.versao} · {v.emitido_em.split("-").reverse().join("/")}
                  {v.atual ? " · atual" : ""}
                </span>
                <span className={cx("rounded-full px-2 py-0.5 text-[11px] font-semibold", COR_STATUS[v.status])}>{NOME_STATUS[v.status]}</span>
              </Link>
            ))}
          </Cartao>
        </>
      ) : null}

      {/* Ações do orçamento (status, WhatsApp, nova versão…) no fim; PDF preso embaixo no celular (Victor, 27/11/2026). */}
      <h2 className="mb-3 mt-8 text-[17px] font-semibold">Ações</h2>
      <div>
      <AcoesOrcamento
        id={orc.id}
        status={orc.status}
        atual={orc.atual}
        podeEditar={dono}
        nomeArquivo={nomeArquivo(proposta)}
        celularCliente={orc.celular ?? orc.telefone ?? ""}
        totalTexto={moeda(total)}
        numeroTexto={numeroExibido(orc.numero, orc.numero_proposta)}
        temItens={itens.length > 0}
        pedido={pedido ? { id: pedido.id, numero: pedido.numero } : null}
      />
      </div>
      {itens.length ? (
        <div className="sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom,0px))] z-10 -mx-4 mt-4 grid grid-cols-2 gap-2 border-t border-borda bg-superficie px-4 py-2 md:hidden">
          <a href={`/orcamentos/${orc.id}/pdf`} target="_blank" rel="noopener" className="flex min-h-11 items-center justify-center rounded-xl border border-borda bg-superficie text-sm font-semibold">
            Ver PDF
          </a>
          <BaixarPdf
            id={orc.id}
            nomeArquivo={nomeArquivo(proposta)}
            marcarEnviado={dono && orc.atual && orc.status === "RASCUNHO"}
            className="flex min-h-11 items-center justify-center rounded-xl bg-marca text-sm font-semibold text-sobre-marca"
          >
            Baixar PDF
          </BaixarPdf>
        </div>
      ) : null}
    </>
  );
}
