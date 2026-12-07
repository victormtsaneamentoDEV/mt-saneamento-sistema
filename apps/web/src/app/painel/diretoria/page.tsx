import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BarrasVerticais } from "@/components/graficos";
import { cx } from "@/components/ui";
import { inteiro, moeda } from "@/lib/formato";
import { moedaCurta } from "@/lib/inicio";
import { carregarDiretoria, type Fatia } from "@/lib/paineis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { Bloco, CabecalhoPainel, Numero, SeloEtapa, SeloPrazo, Vazio } from "../componentes";

export const metadata: Metadata = { title: "Painel da Diretoria" };
export const dynamic = "force-dynamic";

function Barras({ dados, formatar }: { dados: Fatia[]; formatar: (v: number) => string }) {
  const max = Math.max(...dados.map((d) => d.valor), 0);
  return (
    <ul className="space-y-3">
      {dados.map((d) => (
        <li key={d.rotulo}>
          <div className="flex items-baseline justify-between gap-3 text-lg">
            <span className="truncate">{d.rotulo}</span>
            <span className="num shrink-0 font-bold">{formatar(d.valor)}</span>
          </div>
          <div className="mt-1 h-3 rounded-full bg-superficie-2">
            <div className="h-3 rounded-full bg-marca" style={{ width: max > 0 ? `${Math.max((d.valor / max) * 100, d.valor > 0 ? 2 : 0)}%` : "0%" }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function PainelDiretoria() {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "leitura"].includes(s.papel)) redirect("/painel");
  const d = await carregarDiretoria();
  const variacao =
    d.vendasMes !== null && d.vendasMesAnterior ? Math.round(((d.vendasMes - d.vendasMesAnterior) / d.vendasMesAnterior) * 100) : null;
  const atrasados = d.pedidosAtrasados?.length ?? null;
  return (
    <>
      <CabecalhoPainel titulo="Diretoria — visão geral" subtitulo={`Mês de ${d.mesNome}`} />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {d.vendasMes !== null ? (
          <Numero
            rotulo="Vendido no mês (pedidos)"
            valor={moedaCurta(d.vendasMes)}
            detalhe={
              <>
                {inteiro(d.pedidosMes ?? 0)} pedidos
                {variacao !== null ? (
                  <span className={cx("ml-2 font-semibold", variacao >= 0 ? "text-ok" : "text-perigo")}>
                    {variacao >= 0 ? "▲" : "▼"} {Math.abs(variacao)}% vs. mês passado
                  </span>
                ) : null}
              </>
            }
          />
        ) : null}
        {d.orcamentosAbertos ? (
          <Numero
            rotulo="Orçamentos em aberto"
            valor={moedaCurta(d.orcamentosAbertos.valor)}
            detalhe={`${inteiro(d.orcamentosAbertos.quantidade)} rascunhos e enviados`}
          />
        ) : null}
        {atrasados !== null ? (
          <Numero rotulo="Pedidos atrasados" valor={inteiro(atrasados)} tom={atrasados > 0 ? "perigo" : "ok"} detalhe="prazo de entrega vencido" />
        ) : null}
        {d.estoqueValor !== null ? (
          <Numero
            rotulo="Valor em estoque"
            valor={moedaCurta(d.estoqueValor)}
            detalhe={
              <>
                {d.abaixoMinimo !== null ? `${inteiro(d.abaixoMinimo)} abaixo do mínimo` : null}
                {d.comprasACaminho !== null ? ` · ${inteiro(d.comprasACaminho)} compras a caminho` : null}
              </>
            }
          />
        ) : null}
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        {d.vendasPorDia ? (
          <Bloco titulo="Vendas por dia" extra={d.vendasMes !== null ? moeda(d.vendasMes) : undefined} className="xl:col-span-2">
            {d.vendasPorDia.every((v) => v.valor === 0) ? (
              <Vazio>Nenhuma venda (pedido) neste mês ainda.</Vazio>
            ) : (
              <BarrasVerticais
                titulo="Vendas por dia"
                dados={d.vendasPorDia.map((v) => ({ rotulo: v.dia.slice(8, 10), valor: v.valor, texto: moeda(v.valor) }))}
              />
            )}
          </Bloco>
        ) : null}
        {d.porVendedor ? (
          <Bloco titulo="Vendas por vendedor" extra="no mês">
            {d.porVendedor.length === 0 ? <Vazio>Sem vendas no mês.</Vazio> : <Barras dados={d.porVendedor} formatar={moedaCurta} />}
          </Bloco>
        ) : null}
        {d.orcamentosPorStatus ? (
          <Bloco titulo="Orçamentos por situação">
            {d.orcamentosPorStatus.length === 0 ? <Vazio>Nenhum orçamento.</Vazio> : <Barras dados={d.orcamentosPorStatus} formatar={inteiro} />}
          </Bloco>
        ) : null}
        {d.pedidosPorEtapa ? (
          <Bloco titulo="Pedidos em andamento por etapa">
            <Barras dados={d.pedidosPorEtapa} formatar={inteiro} />
          </Bloco>
        ) : null}
        {d.pedidosAtrasados ? (
          <Bloco titulo="Pedidos atrasados" extra={inteiro(d.pedidosAtrasados.length)}>
            {d.pedidosAtrasados.length === 0 ? (
              <Vazio>Nenhum pedido atrasado.</Vazio>
            ) : (
              <ul className="divide-y divide-borda">
                {d.pedidosAtrasados.slice(0, 8).map((p) => (
                  <li key={p.id} className="py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="num text-lg font-bold">Pedido {p.numero}</span>
                      <SeloPrazo prazo={p.prazo_entrega} />
                      <SeloEtapa etapa={p.etapa} />
                    </div>
                    <p className="truncate text-base text-texto-suave">{p.cliente}</p>
                  </li>
                ))}
              </ul>
            )}
          </Bloco>
        ) : null}
      </div>
    </>
  );
}
