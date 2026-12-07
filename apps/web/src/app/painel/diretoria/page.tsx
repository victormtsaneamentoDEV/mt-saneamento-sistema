import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { ChevronRight, Factory, Handshake, Package, Truck, type LucideIcon } from "lucide-react";
import { cx } from "@/components/ui";
import { hojeCuiaba } from "@/lib/datas";
import { inteiro, moeda } from "@/lib/formato";
import { moedaCurta } from "@/lib/inicio";
import { carregarDiretoria, carregarEstoque, carregarFabrica, urgencia, type Fatia, type PedidoPainel } from "@/lib/paineis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { Bloco, corDoTom, Indicador, Indicadores, Quadro, Vazio, type Tom } from "../componentes";

export const metadata: Metadata = { title: "Painel da Diretoria" };
export const dynamic = "force-dynamic";

/** Vermelho se há atraso, amarelo se algo vence em até 3 dias, verde se em dia. */
function tomDosPedidos(pedidos: PedidoPainel[]): Tom {
  if (pedidos.some((p) => urgencia(p.prazo_entrega) === "atrasado")) return "perigo";
  if (pedidos.some((p) => ["hoje", "semana"].includes(urgencia(p.prazo_entrega)))) return "alerta";
  return "ok";
}

const TEXTO_TOM: Record<Tom, string> = { perigo: "Com atraso", alerta: "Atenção", ok: "Em dia", neutro: "—" };

function CartaoArea({ nome, icone: Icone, tom, linhas }: { nome: string; icone: LucideIcon; tom: Tom; linhas: Array<[string, ReactNode, Tom?]> }) {
  const cor = corDoTom(tom);
  return (
    <section className="relative overflow-hidden rounded-[14px] border border-borda bg-superficie p-5">
      <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: cor }} aria-hidden />
      <div className="flex items-center gap-3">
        <Icone className="size-7 text-texto-suave" aria-hidden />
        <h2 className="flex-1 text-2xl font-bold">{nome}</h2>
        <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-base font-bold" style={{ background: `${cor}22`, color: cor }}>
          <span className="size-3 rounded-full" style={{ background: cor }} aria-hidden />
          {TEXTO_TOM[tom]}
        </span>
      </div>
      <dl className="mt-3 space-y-1.5">
        {linhas.map(([rotulo, valor, t]) => (
          <div key={rotulo} className="flex items-baseline justify-between gap-3 text-lg">
            <dt className="text-texto-suave">{rotulo}</dt>
            <dd className="num text-2xl font-bold" style={t ? { color: corDoTom(t) } : undefined}>
              {valor}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function FluxoPedidos({ etapas }: { etapas: Fatia[] }) {
  return (
    <ol className="flex flex-wrap items-stretch gap-2">
      {etapas.map((e, i) => (
        <li key={e.rotulo} className="flex flex-1 items-center gap-2">
          <div className={cx("flex-1 rounded-xl border px-4 py-3 text-center", e.valor > 0 ? "border-marca bg-marca-suave" : "border-borda bg-superficie-2")}>
            <p className="num text-4xl leading-none font-bold">{inteiro(e.valor)}</p>
            <p className="mt-1 text-base font-semibold text-texto-suave">{e.rotulo}</p>
          </div>
          {i < etapas.length - 1 ? <ChevronRight className="size-7 shrink-0 text-texto-suave" aria-hidden /> : null}
        </li>
      ))}
    </ol>
  );
}

function GraficoDias({ dias }: { dias: Array<{ dia: string; valor: number }> }) {
  const max = Math.max(...dias.map((d) => d.valor), 0);
  const melhor = dias.reduce((a, b) => (b.valor > a.valor ? b : a), dias[0]!);
  const hoje = hojeCuiaba();
  return (
    <figure className="flex h-full min-h-48 flex-col">
      <figcaption className="sr-only">Vendas por dia</figcaption>
      <div className="flex min-h-0 flex-1 items-end gap-1.5 border-b border-borda">
        {dias.map((d) => (
          <div key={d.dia} className="relative flex h-full flex-1 items-end justify-center" title={`${d.dia.slice(8, 10)}: ${moeda(d.valor)}`}>
            {d === melhor && d.valor > 0 ? (
              <span className="num absolute text-sm font-bold whitespace-nowrap text-marca" style={{ bottom: `calc(${(d.valor / max) * 85}% + 4px)` }}>
                {moedaCurta(d.valor)}
              </span>
            ) : null}
            <div
              className={cx("w-full max-w-10 rounded-t-md", d.dia === hoje ? "bg-marca" : "bg-marca/55")}
              style={{ height: max > 0 ? `${Math.max((d.valor / max) * 85, d.valor > 0 ? 3 : 0)}%` : "0%" }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1.5" aria-hidden>
        {dias.map((d) => (
          <span key={d.dia} className={cx("num flex-1 text-center text-sm", d.dia === hoje ? "font-bold text-texto" : "text-texto-suave")}>
            {d.dia.slice(8, 10)}
          </span>
        ))}
      </div>
    </figure>
  );
}

function Barras({ dados, formatar }: { dados: Fatia[]; formatar: (v: number) => string }) {
  const max = Math.max(...dados.map((d) => d.valor), 0);
  return (
    <ul className="space-y-3">
      {dados.slice(0, 6).map((d) => (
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
  const [d, fab, est] = await Promise.all([carregarDiretoria(), carregarFabrica(), carregarEstoque()]);
  const hoje = hojeCuiaba();
  const variacao =
    d.vendasMes !== null && d.vendasMesAnterior ? Math.round(((d.vendasMes - d.vendasMesAnterior) / d.vendasMesAnterior) * 100) : null;
  const emAndamento = d.pedidosPorEtapa ? d.pedidosPorEtapa.reduce((t, e) => t + e.valor, 0) : null;
  const atrasados = d.pedidosAtrasados?.length ?? null;

  const comprasAtrasadas = est?.compras ? est.compras.filter((c) => c.previsao && c.previsao < hoje).length : null;
  const tomCompras: Tom = comprasAtrasadas ? "perigo" : d.abaixoMinimo ? "alerta" : "ok";
  const fluxo: Fatia[] | null = d.pedidosPorEtapa
    ? [...d.pedidosPorEtapa, ...(est ? [{ rotulo: "Retirados (15 dias)", valor: est.enviados.length, texto: "" }] : [])]
    : null;

  return (
    <Quadro area="diretoria" titulo="Visão geral da empresa" subtitulo={`Mês de ${d.mesNome}`}>
      <Indicadores>
        <Indicador
          rotulo="Vendido no mês"
          valor={d.vendasMes !== null ? moedaCurta(d.vendasMes) : "—"}
          detalhe={
            <>
              {inteiro(d.pedidosMes ?? 0)} pedidos
              {variacao !== null ? (
                <span className="ml-2 font-semibold" style={{ color: corDoTom(variacao >= 0 ? "ok" : "perigo") }}>
                  {variacao >= 0 ? "▲" : "▼"} {Math.abs(variacao)}% vs. mês passado
                </span>
              ) : null}
            </>
          }
        />
        <Indicador
          rotulo="Orçamentos em aberto"
          valor={d.orcamentosAbertos ? moedaCurta(d.orcamentosAbertos.valor) : "—"}
          detalhe={d.orcamentosAbertos ? `${inteiro(d.orcamentosAbertos.quantidade)} rascunhos e enviados` : undefined}
        />
        <Indicador
          rotulo="Pedidos em andamento"
          valor={emAndamento !== null ? inteiro(emAndamento) : "—"}
          tom={atrasados ? "perigo" : "ok"}
          detalhe={atrasados ? `${inteiro(atrasados)} ${atrasados === 1 ? "atrasado" : "atrasados"}` : "nenhum atrasado"}
        />
        <Indicador
          rotulo="Valor em estoque"
          valor={d.estoqueValor !== null ? moedaCurta(d.estoqueValor) : "—"}
          detalhe={d.abaixoMinimo !== null ? `${inteiro(d.abaixoMinimo)} itens abaixo do mínimo` : undefined}
        />
      </Indicadores>

      <div className="grid shrink-0 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <CartaoArea
          nome="Comercial"
          icone={Handshake}
          tom="ok"
          linhas={[
            ["Vendido no mês", d.vendasMes !== null ? moedaCurta(d.vendasMes) : "—"],
            ["Orçamentos em aberto", d.orcamentosAbertos ? inteiro(d.orcamentosAbertos.quantidade) : "—"],
            ["Pedidos no mês", inteiro(d.pedidosMes ?? 0)],
          ]}
        />
        {fab ? (
          <CartaoArea
            nome="Fábrica"
            icone={Factory}
            tom={tomDosPedidos(fab.pedidos)}
            linhas={[
              ["Pedidos na fábrica", inteiro(fab.pedidos.length)],
              ["Peças a fabricar", inteiro(fab.totalPecas)],
              ["Atrasados", inteiro(fab.atrasados), fab.atrasados > 0 ? "perigo" : undefined],
            ]}
          />
        ) : null}
        {est ? (
          <CartaoArea
            nome="Estoque"
            icone={Package}
            tom={tomDosPedidos(est.abertos)}
            linhas={[
              ["Pedidos a separar", inteiro(est.abertos.length)],
              [
                "Atrasados",
                inteiro(est.abertos.filter((p) => urgencia(p.prazo_entrega) === "atrasado").length),
                est.abertos.some((p) => urgencia(p.prazo_entrega) === "atrasado") ? "perigo" : undefined,
              ],
              ["Retirados (15 dias)", inteiro(est.enviados.length)],
            ]}
          />
        ) : null}
        <CartaoArea
          nome="Compras"
          icone={Truck}
          tom={tomCompras}
          linhas={[
            ["Compras a caminho", d.comprasACaminho !== null ? inteiro(d.comprasACaminho) : "—"],
            ["Previsão vencida", comprasAtrasadas !== null ? inteiro(comprasAtrasadas) : "—", comprasAtrasadas ? "perigo" : undefined],
            ["Abaixo do mínimo", d.abaixoMinimo !== null ? inteiro(d.abaixoMinimo) : "—", d.abaixoMinimo ? "alerta" : undefined],
          ]}
        />
      </div>

      {fluxo ? (
        <section className="shrink-0 rounded-[14px] border border-borda bg-superficie px-5 py-4">
          <h2 className="mb-3 text-xl font-bold">Fluxo dos pedidos</h2>
          <FluxoPedidos etapas={fluxo} />
        </section>
      ) : null}

      <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-3">
        {d.vendasPorDia ? (
          <Bloco titulo="Vendas por dia" extra={d.vendasMes !== null ? moeda(d.vendasMes) : undefined} className="xl:col-span-2">
            {d.vendasPorDia.every((v) => v.valor === 0) ? <Vazio>Nenhuma venda (pedido) neste mês ainda.</Vazio> : <GraficoDias dias={d.vendasPorDia} />}
          </Bloco>
        ) : null}
        {d.porVendedor ? (
          <Bloco titulo="Vendas por vendedor" extra="no mês">
            {d.porVendedor.length === 0 ? <Vazio>Sem vendas no mês.</Vazio> : <Barras dados={d.porVendedor} formatar={moedaCurta} />}
          </Bloco>
        ) : null}
      </div>
    </Quadro>
  );
}
