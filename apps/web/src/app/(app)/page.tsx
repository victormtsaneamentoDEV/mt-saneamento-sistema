import Link from "next/link";
import { ChevronLeft, ChevronRight, FileBarChart } from "lucide-react";
import { BarrasHorizontais, BarrasVerticais } from "@/components/graficos";
import { Cartao, cx } from "@/components/ui";
import { inteiro, moeda } from "@/lib/formato";
import { ETAPAS, NOME_ETAPA, type Etapa } from "@/lib/pedidos";
import { NumeroContando } from "@/components/numero-contando";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { InicioTopo } from "./inicio-topo";

export const dynamic = "force-dynamic";

interface Painel {
  mes: string;
  ve_custo: boolean;
  ve_vendas: boolean;
  estoque: {
    unidades: number;
    valor: number | null;
    com_estoque: number;
    repor: number;
    zerados: number;
    negativos: number;
    sem_valor: number | null;
    em_revisao: number;
  };
  categorias: Array<{
    categoria: string;
    produtos: number;
    unidades: number;
    repor: number;
    valor: number | null;
  }>;
  pedidos_etapa: Partial<Record<Etapa, number>>;
  pedidos_atrasados: number;
  orcamentos?: {
    abertos: number;
    abertos_valor: number;
    emitidos_mes: number;
    emitidos_valor: number;
    aprovados_mes: number;
    perdidos_mes: number;
    aprovados_90: number;
    perdidos_90: number;
  };
  vendedores?: Array<{
    nome: string;
    vendido: number;
    pedidos: number;
    orcamentos: number;
  }>;
  vendas_meses?: Array<{ mes: string; valor: number; pedidos: number }>;
  vendido_mes?: number;
  pedidos_mes?: number;
  receber?: {
    aberto: number;
    vencido: number;
    vencidas: number;
    proximos_30: number;
  };
}

const MES_CURTO = new Intl.DateTimeFormat("pt-BR", {
  month: "short",
  timeZone: "UTC",
});
const MES_LONGO = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const mesCurto = (iso: string) =>
  MES_CURTO.format(new Date(`${iso.slice(0, 10)}T12:00:00Z`)).replace(".", "");
const mesLongo = (iso: string) =>
  MES_LONGO.format(new Date(`${iso.slice(0, 10)}T12:00:00Z`));
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const moedaCurta = (v: number) =>
  v >= 1_000_000
    ? `R$ ${(v / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} mi`
    : v >= 10_000
      ? `R$ ${Math.round(v / 1000).toLocaleString("pt-BR")} mil`
      : moeda(v);

function somarMes(iso: string, n: number) {
  const [a, m] = iso.split("-").map(Number);
  return new Date(Date.UTC(a!, m! - 1 + n, 1)).toISOString().slice(0, 7);
}

function Indicador({
  rotulo,
  valor,
  href,
  tom,
  detalhe,
}: {
  rotulo: string;
  valor: string;
  href?: string;
  tom?: "perigo" | "alerta" | "neutro" | "ok";
  detalhe?: string;
}) {
  const corpo = (
    <Cartao
      className={cx("h-full p-4", href && "transition hover:border-marca")}
    >
      <p className="text-xs font-medium text-texto-suave">{rotulo}</p>
      <p
        className={cx(
          "num mt-1 text-2xl font-bold",
          tom === "perigo" && "text-perigo",
          tom === "alerta" && "text-alerta",
          tom === "neutro" && "text-neutro",
          tom === "ok" && "text-ok",
        )}
      >
        <NumeroContando texto={valor} />
      </p>
      {detalhe ? (
        <p className="mt-0.5 text-xs text-texto-suave">{detalhe}</p>
      ) : null}
    </Cartao>
  );
  return href ? (
    <Link href={href} className="block">
      {corpo}
    </Link>
  ) : (
    corpo
  );
}

function Secao({
  titulo,
  children,
  acao,
}: {
  titulo: string;
  children: React.ReactNode;
  acao?: React.ReactNode;
}) {
  return (
    <section className="mt-6">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-texto-suave">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

export default async function Inicio({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const sp = await searchParams;
  const s = await exigirSessaoAtiva();
  const mesParam =
    sp.mes && /^\d{4}-\d{2}$/.test(sp.mes) ? `${sp.mes}-01` : undefined;
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc(
    "painel",
    mesParam ? { mes: mesParam } : {},
  );
  if (error || !data) throw new Error("O painel não carregou. Atualize a página.");
  const p = data as unknown as Painel;
  const e = p.estoque;
  const mes = p.mes.slice(0, 7);
  const mesAtual = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
  })
    .format(new Date())
    .slice(0, 7);
  const o = p.orcamentos;
  const decididos = o ? o.aprovados_90 + o.perdidos_90 : 0;
  const etapasAbertas = ETAPAS.filter((x) => x !== "ENTREGUE");
  const emAndamento = etapasAbertas.reduce(
    (a, x) => a + (p.pedidos_etapa[x] ?? 0),
    0,
  );

  // Categorias: as 10 maiores em barras; o resto vira uma linha de texto (barra de "Outras" distorceria a escala).
  const cats = p.categorias.filter((c) =>
    p.ve_custo ? Number(c.valor) > 0 : Number(c.unidades) > 0,
  );
  const topo = cats.slice(0, 10);
  const resto = cats.slice(10);
  const barrasCat = topo.map((c) => ({
    rotulo: c.categoria,
    valor: Number(p.ve_custo ? c.valor : c.unidades),
    texto: p.ve_custo
      ? moedaCurta(Number(c.valor))
      : `${inteiro(c.unidades)} un.`,
  }));
  const somaResto = resto.reduce(
    (a, c) => a + Number(p.ve_custo ? c.valor : c.unidades),
    0,
  );
  const semVendas = !p.vendas_meses?.some((m) => Number(m.valor) > 0);

  return (
    <>
      <InicioTopo nome={s.nome} papel={s.papel} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold tracking-tight">Resumo do mês</h2>
        {p.ve_vendas ? (
          <nav
            aria-label="Mês do painel"
            className="flex items-center gap-1 rounded-full border border-borda bg-superficie px-1"
          >
            <Link
              href={`/?mes=${somarMes(p.mes, -1)}`}
              aria-label="Mês anterior"
              className="inline-flex size-9 items-center justify-center rounded-full hover:bg-superficie-2"
            >
              <ChevronLeft className="size-4" aria-hidden />
            </Link>
            <span className="min-w-32 text-center text-sm font-medium">
              {maiuscula(mesLongo(p.mes))}
            </span>
            {mes < mesAtual ? (
              <Link
                href={`/?mes=${somarMes(p.mes, 1)}`}
                aria-label="Próximo mês"
                className="inline-flex size-9 items-center justify-center rounded-full hover:bg-superficie-2"
              >
                <ChevronRight className="size-4" aria-hidden />
              </Link>
            ) : (
              <span className="size-9" />
            )}
          </nav>
        ) : null}
      </div>

      {/* Destaques */}
      <div className="grid gap-3 md:grid-cols-2">
        {p.vendido_mes !== undefined ? (
          <Cartao className="brilho bg-marca p-5 text-sobre-marca">
            <p className="text-sm opacity-90">Vendido em {mesLongo(p.mes)}</p>
            <p className="num mt-1 text-3xl font-bold">
              <NumeroContando texto={moeda(p.vendido_mes)} />
            </p>
            <p className="num mt-1 text-sm opacity-90">
              {inteiro(p.pedidos_mes)}{" "}
              {p.pedidos_mes === 1 ? "pedido" : "pedidos"} (sem cancelados)
            </p>
          </Cartao>
        ) : null}
        {p.ve_custo ? (
          <Cartao
            className={cx(
              "brilho p-5",
              p.vendido_mes === undefined &&
                "bg-marca text-sobre-marca",
            )}
          >
            <p className="text-sm opacity-90">
              Valor em estoque (custo com IPI)
            </p>
            <p className="num mt-1 text-3xl font-bold">
              <NumeroContando texto={moeda(e.valor)} />
            </p>
            <p className="num mt-1 text-sm opacity-80">
              {inteiro(e.unidades)} unidades
            </p>
          </Cartao>
        ) : (
          <Cartao className="brilho p-5">
            <p className="text-sm text-texto-suave">Unidades em estoque</p>
            <p className="num mt-1 text-3xl font-bold">
              <NumeroContando texto={inteiro(e.unidades)} />
            </p>
          </Cartao>
        )}
      </div>

      {p.vendas_meses ? (
        <Secao titulo="Vendas dos últimos 12 meses">
          <Cartao className="p-4">
            {semVendas ? (
              <p className="py-6 text-center text-sm text-texto-suave">
                Nenhuma venda registrada ainda. As vendas entram aqui quando um
                orçamento é marcado como “Aprovado (vendeu)”.
              </p>
            ) : (
              <BarrasVerticais
                titulo="Vendas por mês"
                dados={p.vendas_meses.map((m) => ({
                  rotulo: mesCurto(m.mes),
                  valor: Number(m.valor),
                  texto: `${moeda(Number(m.valor))} · ${m.pedidos} ${m.pedidos === 1 ? "pedido" : "pedidos"}`,
                  destaque: m.mes.slice(0, 7) === mes,
                }))}
              />
            )}
          </Cartao>
        </Secao>
      ) : null}

      {o ? (
        <Secao
          titulo="Orçamentos"
          acao={
            <Link
              href="/orcamentos?todos=1"
              className="text-sm font-medium text-marca"
            >
              Ver todos
            </Link>
          }
        >
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Indicador
              rotulo="Em aberto"
              valor={inteiro(o.abertos)}
              detalhe={moeda(o.abertos_valor)}
              href="/orcamentos?todos=1"
            />
            <Indicador
              rotulo={`Emitidos em ${mesCurto(p.mes)}`}
              valor={inteiro(o.emitidos_mes)}
              detalhe={moeda(o.emitidos_valor)}
            />
            <Indicador
              rotulo={`Aprovados / perdidos (${mesCurto(p.mes)})`}
              valor={`${inteiro(o.aprovados_mes)} / ${inteiro(o.perdidos_mes)}`}
            />
            <Indicador
              rotulo="Taxa de aprovação (90 dias)"
              valor={
                decididos
                  ? `${Math.round((o.aprovados_90 / decididos) * 100)}%`
                  : "—"
              }
              detalhe={
                decididos
                  ? `${o.aprovados_90} de ${decididos} decididos`
                  : "Nenhum aprovado/perdido ainda"
              }
            />
          </div>
        </Secao>
      ) : null}

      {p.vendedores && p.vendedores.length ? (
        <Secao titulo={`Por vendedor em ${mesLongo(p.mes)}`}>
          <Cartao className="p-4">
            <BarrasHorizontais
              titulo="Vendido por vendedor"
              dados={p.vendedores.map((v) => ({
                rotulo: `${v.nome} · ${v.pedidos} ped. · ${v.orcamentos} orç.`,
                valor: Number(v.vendido),
                texto: moeda(Number(v.vendido)),
              }))}
            />
          </Cartao>
        </Secao>
      ) : null}

      <Secao
        titulo={`Pedidos em andamento (${emAndamento})`}
        acao={
          <Link href="/pedidos" className="text-sm font-medium text-marca">
            Abrir pedidos
          </Link>
        }
      >
        <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
          <Cartao className="p-4">
            <BarrasHorizontais
              titulo="Pedidos por etapa"
              dados={etapasAbertas.map((x) => ({
                rotulo: NOME_ETAPA[x],
                valor: p.pedidos_etapa[x] ?? 0,
                texto: inteiro(p.pedidos_etapa[x] ?? 0),
              }))}
            />
          </Cartao>
          <Indicador
            rotulo="Com entrega atrasada"
            valor={inteiro(p.pedidos_atrasados)}
            tom={p.pedidos_atrasados ? "perigo" : undefined}
            href="/pedidos"
          />
        </div>
      </Secao>

      {p.receber ? (
        <Secao titulo="A receber">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            <Indicador
              rotulo="Em aberto"
              valor={moedaCurta(p.receber.aberto)}
              detalhe={moeda(p.receber.aberto)}
            />
            <Indicador
              rotulo="Vencido"
              valor={moedaCurta(p.receber.vencido)}
              detalhe={`${p.receber.vencidas} ${p.receber.vencidas === 1 ? "parcela" : "parcelas"}`}
              tom={p.receber.vencido ? "perigo" : undefined}
            />
            <Indicador
              rotulo="Próximos 30 dias"
              valor={moedaCurta(p.receber.proximos_30)}
              detalhe={moeda(p.receber.proximos_30)}
            />
          </div>
        </Secao>
      ) : null}

      <Secao titulo="Estoque">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Indicador
            rotulo="Com estoque"
            valor={inteiro(e.com_estoque)}
            href="/estoque?filtro=OK"
          />
          <Indicador
            rotulo="Para repor (≤ mínimo)"
            valor={inteiro(e.repor)}
            href="/estoque?filtro=REPOR"
            tom="alerta"
          />
          <Indicador
            rotulo="Zerados"
            valor={inteiro(e.zerados)}
            href="/estoque?filtro=ZERADO"
            tom="neutro"
          />
          <Indicador
            rotulo="Saldo negativo"
            valor={inteiro(e.negativos)}
            href="/estoque?filtro=NEGATIVO"
            tom={e.negativos ? "perigo" : undefined}
          />
        </div>
        {barrasCat.length ? (
          <Cartao className="mt-3 p-4">
            <h3 className="mb-3 text-sm font-semibold">
              {p.ve_custo ? "Valor por categoria" : "Unidades por categoria"}
            </h3>
            <BarrasHorizontais
              titulo="Estoque por categoria"
              dados={barrasCat}
            />
            {resto.length ? (
              <p className="mt-3 text-sm text-texto-suave">
                + outras {resto.length} categorias:{" "}
                {p.ve_custo ? moeda(somaResto) : `${inteiro(somaResto)} un.`} ·{" "}
                <Link
                  href="/mais/relatorios"
                  className="font-medium text-marca"
                >
                  ver no relatório
                </Link>
              </p>
            ) : null}
          </Cartao>
        ) : null}
      </Secao>

      {/* Acertos de cadastro: só Admin e Estoque (mesma regra do menu Mais). */}
      {["admin", "estoque"].includes(s.papel) ? (
        <Secao titulo="Pendências do cadastro">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {e.sem_valor !== null ? (
              <Indicador
                rotulo="Sem valor unitário"
                valor={inteiro(e.sem_valor)}
                href="/mais/pendencias?filtro=SEM_VALOR"
                tom="alerta"
              />
            ) : null}
            <Indicador
              rotulo="Em revisão"
              valor={inteiro(e.em_revisao)}
              href="/mais/pendencias?filtro=REVISAO"
              tom="alerta"
            />
          </div>
        </Secao>
      ) : null}

      <Link
        href="/mais/relatorios"
        className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-borda bg-superficie text-sm font-semibold"
      >
        <FileBarChart className="size-4" aria-hidden /> Relatórios em PDF e
        Excel
      </Link>
    </>
  );
}
