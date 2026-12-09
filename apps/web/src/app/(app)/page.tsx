import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { BarrasHorizontais } from "@/components/graficos";
import { Cartao, Painel, cx } from "@/components/ui";
import { carregarInicio, moedaCurta, type BarrasInicio, type Grafico, type MesInicio, type Numero, type Tom } from "@/lib/inicio";
import { inteiro, moeda } from "@/lib/formato";
import type { MetaDoMes } from "@/lib/meta";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { SuaVezLista } from "./sua-vez-lista";

export const dynamic = "force-dynamic";

const CHIP: Record<Tom, string> = {
  perigo: "bg-perigo-fundo text-perigo",
  alerta: "bg-obra-fundo text-obra-texto",
  marca: "bg-marca-suave text-epoxi",
  ok: "bg-ok-fundo text-ok",
};

function saudacao(): string {
  const h = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Cuiaba", hour: "numeric", hour12: false }).format(new Date()));
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

const plural = (n: number, um: string, varios: string) => `${inteiro(n)} ${n === 1 ? um : varios}`;

const hoje = () =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", weekday: "long", day: "numeric", month: "long" })
    .format(new Date())
    .replace(/^./, (c) => c.toUpperCase());

/** Cartão de número: rótulo, valor grande, detalhe e chip de estado opcional. */
function CartaoNumero({ n }: { n: Numero }) {
  const corpo = (
    <Cartao className={cx("grid h-full min-w-0 gap-1.5 rounded-[10px] px-4 py-4 md:px-[18px]", n.href && "cartao-sobe")}>
      <span className="text-[13px] text-texto-suave">{n.rotulo}</span>
      <span className="num truncate text-2xl font-bold tracking-tight sm:text-[28px]">{n.valor}</span>
      <span className="flex flex-wrap items-center gap-2 text-[13px] text-texto-suave">
        {n.detalhe ? <span>{n.detalhe}</span> : null}
        {n.chip ? <span className={cx("whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold", CHIP[n.chip.tom])}>{n.chip.texto}</span> : null}
      </span>
    </Cartao>
  );
  return n.href ? (
    <Link href={n.href} className="block min-w-0 rounded-[10px]">
      {corpo}
    </Link>
  ) : (
    corpo
  );
}

/** Setinha do mês (‹ Novembro de 2026 ›): muda os números "do mês" e o gráfico. */
function SeletorMes({ m }: { m: MesInicio }) {
  const seta = "inline-flex size-9 items-center justify-center rounded-full hover:bg-superficie-2";
  return (
    <nav aria-label="Mês do Início" className="flex items-center gap-1 rounded-full border border-borda bg-superficie px-1">
      <Link href={`/?mes=${m.anterior}`} aria-label="Mês anterior" className={seta} scroll={false}>
        <ChevronLeft className="size-4" aria-hidden />
      </Link>
      <span className="min-w-36 text-center text-sm font-semibold">{m.nome}</span>
      {m.proximo ? (
        <Link href={`/?mes=${m.proximo}`} aria-label="Próximo mês" className={seta} scroll={false}>
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : (
        <span className="size-9" aria-hidden />
      )}
    </nav>
  );
}

/** Barras horizontais do setor (embaixo das pendências). */
function PainelBarras({ b }: { b: BarrasInicio }) {
  return (
    <Painel titulo={b.titulo} extra={b.extra}>
      <div className="p-4 md:p-[18px]">
        {b.dados.length ? (
          <BarrasHorizontais titulo={b.titulo} dados={b.dados} />
        ) : (
          <p className="py-6 text-center text-sm text-texto-suave">{b.vazio}</p>
        )}
        {b.rodape || b.href ? (
          <p className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[13px] text-texto-suave">
            <span>{b.rodape}</span>
            {b.href ? (
              <Link href={b.href} className="font-semibold text-epoxi">
                Ver detalhes
              </Link>
            ) : null}
          </p>
        ) : null}
      </div>
    </Painel>
  );
}

/** Barras por dia do mês; o dia com mais lançamentos em amarelo obra, os outros em azul epóxi. */
function GraficoDias({ g }: { g: Grafico }) {
  const max = Math.max(...g.dias.map((d) => d.valor), 0);
  const escala = Math.max(max, 1);
  const total = g.dias.reduce((a, d) => a + d.valor, 0);
  return (
    <Painel titulo={g.titulo} extra={g.resumo}>
      <figure className="px-4 pb-3 pt-4 md:px-[18px]">
        <figcaption className="pb-3 text-[13px] text-texto-suave">{g.legenda}</figcaption>
        {total === 0 ? (
          <p className="py-8 text-center text-sm text-texto-suave">Nenhum lançamento neste mês ainda.</p>
        ) : (
          <>
            <div className="flex h-40 items-end gap-[2px] border-b border-borda" role="list" aria-label={g.titulo}>
              {g.dias.map((d) => {
                const rot = `${d.dia.slice(8, 10)}/${d.dia.slice(5, 7)}`;
                return (
                  <div
                    key={d.dia}
                    role="listitem"
                    tabIndex={0}
                    aria-label={`${rot}: ${inteiro(d.valor)}`}
                    title={`${rot}: ${inteiro(d.valor)}`}
                    className="group relative flex h-full min-w-0 flex-1 items-end justify-center outline-none"
                  >
                    <div
                      className={cx("w-[64%] max-w-6 rounded-t-[2px]", d.valor === max ? "bg-obra" : "bg-epoxi group-hover:opacity-80")}
                      style={{ height: `${d.valor > 0 ? Math.max((d.valor / escala) * 100, 3) : 0}%` }}
                    />
                    <span className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-md bg-texto px-2 py-1 text-xs text-fundo shadow group-hover:block group-focus:block">
                      {rot}: {inteiro(d.valor)}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="num mt-1 flex gap-[2px]" aria-hidden>
              {g.dias.map((d, i) => (
                <span key={d.dia} className={cx("min-w-0 flex-1 text-center text-[10px] text-texto-suave", i % 2 === 1 && "invisible", i % 4 === 2 && "max-sm:invisible")}>
                  {Number(d.dia.slice(8, 10))}
                </span>
              ))}
            </div>
          </>
        )}
      </figure>
    </Painel>
  );
}

const pctBr = (f: number) => `${(f * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

/**
 * Meta do mês (Victor, 09/12/2026; só Admin/Gerente): faturado na aprovação × meta, lucro líquido × meta de % e a
 * "gordura" (lucro acima da meta) que dá para ceder num cliente difícil sem o mês cair abaixo.
 */
function PainelMeta({ m, nomeMes }: { m: MetaDoMes; nomeMes: string }) {
  const parte = m.meta.faturamento > 0 ? Math.min(m.faturado / m.meta.faturamento, 1) : 0;
  const metaPct = pctBr(m.meta.lucro);
  const corLucro = m.faturado === 0 ? "text-texto-suave" : m.lucro < 0 ? "text-perigo" : m.percentual < m.meta.lucro - 1e-9 ? "text-alerta" : "text-ok";
  const inicio = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m.meta.inicio}-15T12:00:00Z`));
  return (
    <Painel titulo="Meta do mês" extra={m.valendo ? nomeMes : `prévia · vale a partir de ${inicio}`}>
      <div className="grid gap-4 p-4 md:grid-cols-3 md:p-[18px]">
        <div className="grid content-start gap-1.5">
          <span className="text-[13px] text-texto-suave">Faturado (aprovados no mês)</span>
          <span className="num text-2xl font-bold tracking-tight">{moedaCurta(m.faturado)}</span>
          <div className="h-2 overflow-hidden rounded-full bg-superficie-2" role="progressbar" aria-valuenow={Math.round(parte * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Faturado da meta">
            <div className={cx("h-full rounded-full", parte >= 1 ? "bg-ok" : "bg-epoxi")} style={{ width: `${parte * 100}%` }} />
          </div>
          <span className="text-[13px] text-texto-suave">
            {pctBr(parte)} de {moedaCurta(m.meta.faturamento)} · {plural(m.pedidos, "pedido", "pedidos")}
          </span>
          {m.faltaFaturar > 0 && m.diasUteis > 0 ? (
            <span className="text-[13px] text-texto-suave">
              Faltam {moedaCurta(m.faltaFaturar)}: ≈ {moedaCurta(m.faltaFaturar / m.diasUteis)} por dia útil ({m.diasUteis})
            </span>
          ) : null}
        </div>
        <div className="grid content-start gap-1.5">
          <span className="text-[13px] text-texto-suave">Lucro líquido (meta {metaPct})</span>
          <span className={cx("num text-2xl font-bold tracking-tight", corLucro)}>{m.faturado > 0 ? pctBr(m.percentual) : "—"}</span>
          <span className="num text-[13px] text-texto-suave">
            {moeda(m.lucro)} · meta no mês {moedaCurta(m.meta.faturamento * m.meta.lucro)}
          </span>
          <span className="text-[13px] text-texto-suave">Depois de impostos, frete, despesas e comissão.</span>
        </div>
        <div className={cx("grid content-start gap-1.5 rounded-lg px-3 py-3", m.gordura >= 0 ? "bg-ok-fundo" : "bg-alerta-fundo")}>
          <span className="text-[13px] font-semibold">{m.gordura >= 0 ? "Gordura para negociar" : "Abaixo da meta"}</span>
          <span className={cx("num text-2xl font-bold tracking-tight", m.gordura >= 0 ? "text-ok" : "text-alerta")}>{moeda(Math.abs(m.gordura))}</span>
          <span className="text-[13px]">
            {m.gordura >= 0
              ? `De lucro acima de ${metaPct}: dá para ceder até isso num cliente difícil e o mês fecha na meta.`
              : `Falta esse lucro para o mês voltar a ${metaPct}: as próximas vendas precisam de margem maior.`}
          </span>
        </div>
      </div>
      {m.semConta ? (
        <p className="px-4 pb-3 text-xs text-texto-suave md:px-[18px]">{plural(m.semConta, "pedido entrou", "pedidos entraram")} só no faturado (orçamento sem itens para a conta).</p>
      ) : null}
    </Painel>
  );
}

export default async function Inicio({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const sp = await searchParams;
  const s = await exigirSessaoAtiva();
  const d = await carregarInicio(s.papel, s.usuarioId, sp.mes);

  return (
    <>
      <div className="grid gap-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight md:text-[32px]">
              {saudacao()}, {s.nome.split(" ")[0]}
            </h1>
            <p className="mt-1 text-texto-suave">{hoje()}</p>
          </div>
          <SeletorMes m={d.mes} />
        </div>

        <Link
          href="/busca"
          className="flex min-h-12 items-center gap-3 rounded-[10px] border border-borda bg-superficie px-3 text-[15px] text-texto-suave hover:border-borda-forte md:hidden"
        >
          <Search className="size-5" aria-hidden /> Buscar produto, orçamento, cliente…
        </Link>

        {d.aviso ? (
          <p role="status" className="rounded-[10px] border border-borda bg-superficie px-4 py-3 text-sm text-texto-suave">
            {d.aviso}
          </p>
        ) : null}

        {d.numeros.length ? (
          <section aria-label="Números do setor" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {d.numeros.map((n) => (
              <CartaoNumero key={n.rotulo} n={n} />
            ))}
          </section>
        ) : null}

        {d.meta ? <PainelMeta m={d.meta} nomeMes={d.mes.nome} /> : null}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="grid min-w-0 gap-6">
          {s.papel !== "leitura" ? (
            <Painel
              titulo="O que precisa de você hoje"
              extra={d.pendencias.length ? `${d.pendencias.length} ${d.pendencias.length === 1 ? "item" : "itens"}` : undefined}
            >
              <SuaVezLista itens={d.pendencias} />
            </Painel>
          ) : null}
          {d.barras ? <PainelBarras b={d.barras} /> : null}
          </div>
          <div className="grid min-w-0 gap-6">
            {d.grafico ? <GraficoDias g={d.grafico} /> : null}
            <Painel titulo="Atalhos">
              <div className="grid grid-cols-2 gap-2 p-4 md:p-[18px]">
                {d.atalhos.map((a) => (
                  <Link
                    key={a.href + a.titulo}
                    href={a.href}
                    className="min-w-0 rounded-lg border border-borda bg-fundo px-3.5 py-3 hover:border-epoxi"
                  >
                    <b className="block truncate text-sm">{a.titulo}</b>
                    <small className="block truncate text-xs text-texto-suave">{a.detalhe}</small>
                  </Link>
                ))}
              </div>
            </Painel>
          </div>
        </div>
      </div>

    </>
  );
}
