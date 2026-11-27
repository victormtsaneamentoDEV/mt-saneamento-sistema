import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { calcularResultadoLiquido, lerConfigResultado, nomeRegistroOrcamento, numeroExibido } from "@mt-saneamento/regras";
import { Aviso, Cartao, Titulo, cx } from "@/components/ui";
import { moeda } from "@/lib/formato";
import { carregarOrcamento, COR_STATUS, NOME_STATUS } from "@/lib/orcamentos";
import { calcularLinhas, nomeArquivo, montarDadosPropostaSeguro } from "./util";
import { veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { AcoesOrcamento } from "./acoes-ui";
import { AdicionarItem } from "./adicionar";
import { Cabecalho } from "./cabecalho";
import { ListaItens } from "./itens";
import { QuadroResultado } from "./resultado";
import { TotalEditavel } from "./ajustar-total";

export const dynamic = "force-dynamic";
// "Montar com IA" (ação deste orçamento) pode levar 1–2 minutos num pedido grande.
export const maxDuration = 300;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: `Orçamento ${(await params).id}` };
}

export default async function Orcamento({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const s = await exigirSessaoAtiva();
  if (!veCusto(s.papel)) redirect("/");
  const dados = await carregarOrcamento(id);
  const supabase = await clienteServidor();
  const [{ data: pedido }, { data: cfgs }] = await Promise.all([
    supabase.from("pedidos").select("id, numero").eq("orcamento_id", id).maybeSingle(),
    supabase.from("configuracoes").select("chave, valor").eq("chave", "resultado_liquido"),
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
  const cfgResultado = lerConfigResultado(cfgs?.[0]?.valor);
  const difal = Number(itens[0]?.difal ?? 0);
  const opcoesResultado = {
    cif: /^\s*CIF/i.test(orc.frete ?? ""),
    difal,
    comissao: Number(orc.comissao),
    contribuinte: orc.cliente_contribuinte,
    uf: orc.entrega_uf,
    fretePct: orc.frete_pct === null ? null : Number(orc.frete_pct),
    despesasPct: orc.despesas_pct === null ? null : Number(orc.despesas_pct),
    removidos: orc.impostos_removidos ?? [],
  };
  const resultado = calcularResultadoLiquido(
    itens.map((i) => ({ descricao: i.descricao, quantidade: Number(i.quantidade), custoComIpi: Number(i.custo_com_ipi) + juntasItem(i), precoComIpi: Number(i.preco_com_ipi), aliquotaIpi: Number(i.aliquota_ipi) })),
    opcoesResultado,
    cfgResultado,
  );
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
    aliquotaIpi: Number(i.aliquota_ipi),
  }));
  return (
    <>
      <Titulo voltar="/orcamentos">
        Nº {numeroExibido(orc.numero, orc.numero_proposta)}
      </Titulo>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className={cx("rounded-full px-2.5 py-1 text-xs font-semibold", COR_STATUS[orc.status])}>{NOME_STATUS[orc.status]}</span>
        <span className="truncate text-sm text-texto-suave">{registro}</span>
        <span className="text-sm text-texto-suave">· {vendedor.nome}</span>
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
        <div className="mb-3 rounded-xl border border-alerta/40 bg-alerta-fundo px-3 py-2 text-sm font-semibold text-alerta">
          Sem {(orc.impostos_removidos ?? []).map((k) => (k === "IRPJ_CSLL" ? "IRPJ + CSLL" : k)).join(", ")} nesta proposta
        </div>
      ) : null}
      <Cartao className="mb-4 grid grid-cols-2 gap-2 p-4 text-center sm:grid-cols-4">
        <div>
          <p className="text-xs text-texto-suave">Total (c/ IPI)</p>
          <TotalEditavel orcamentoId={orc.id} total={total} custo={Math.round(custoTotal * 100) / 100} editavel={editavel && itens.length > 0} editado={itens.some((i) => i.multiplicador_antes_ajuste !== null)} previa={{ itens: itensPrevia, opcoes: opcoesResultado, cfg: cfgResultado }} />
        </div>
        <div>
          <p className="text-xs text-texto-suave">Custo</p>
          <p className="num text-lg font-semibold text-texto-suave">{moeda(Math.round(custoTotal * 100) / 100)}</p>
        </div>
        <div>
          <p className="text-xs text-texto-suave">Margem</p>
          {/* Mesmas cores dos itens: negativa vermelho, abaixo de 30% amarelo, a partir de 30% verde. */}
          <p className={cx("num text-lg font-semibold", margemTotal === null ? "text-texto-suave" : margemTotal < 0 ? "text-perigo" : margemTotal < 30 ? "text-alerta" : "text-ok")}>
            {margemTotal === null ? "—" : `${margemTotal.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`}
          </p>
        </div>
        <div>
          <p className="text-xs text-texto-suave">Lucro líquido</p>
          {/* Lucro de verdade (depois de impostos, frete, despesas e comissão) — o mesmo do quadro abaixo. */}
          <p className={cx("num text-lg font-semibold", !itens.length ? "text-texto-suave" : resultado.situacao === "prejuizo" ? "text-perigo" : resultado.situacao === "abaixo" ? "text-alerta" : "text-ok")}>
            {itens.length ? `${(resultado.percentual * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%` : "—"}
          </p>
        </div>
      </Cartao>

      {itens.length ? <QuadroResultado r={resultado} difal={difal} uf={orc.entrega_uf} meta={cfgResultado.meta_lucro} encargosNoPreco={orc.encargos_no_preco} contribuinte={orc.cliente_contribuinte} /> : null}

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

      <h2 className="mb-2 mt-6 font-semibold">Itens ({itens.length})</h2>
      {editavel ? <AdicionarItem orcamentoId={orc.id} modalidade={orc.modalidade_custo} /> : null}
      <ListaItens
        itens={itens}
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

      <h2 className="mb-2 mt-6 font-semibold">Cliente, entrega e condições</h2>
      <Cabecalho orc={orc} editavel={editavel} />

      {versoes.length > 1 ? (
        <>
          <h2 className="mb-2 mt-6 font-semibold">Versões</h2>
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
    </>
  );
}
