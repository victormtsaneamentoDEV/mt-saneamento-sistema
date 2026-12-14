import Link from "next/link";
import type { ReactNode } from "react";
import { BarChart3, CheckCircle2, Factory, LogOut, Package, PaintBucket, Truck, type LucideIcon } from "lucide-react";
import { cx } from "@/components/ui";
import { dataLonga, hojeCuiaba } from "@/lib/datas";
import { qtd } from "@/lib/formato";
import { diasAte, urgencia, type ItemPainel, type PedidoPainel, type Urgencia } from "@/lib/paineis";
import { NOME_ETAPA, type Etapa } from "@/lib/pedidos";
import { TelaTV } from "./tela-tv";

/*
 * Padrão único dos painéis de TV (Victor, 07/12/2026: "algo padronizado para não se perder"):
 *   1. Cabeçalho: faixa com a cor da área, nome do painel, relógio e hora da última atualização.
 *   2. Faixa de números (sempre 4 cartões do mesmo tamanho).
 *   3. Conteúdo: pedidos em 4 colunas pelo prazo (Atrasados · Próximos 3 dias · No prazo · Sem prazo).
 *   4. Rodapé com a legenda das cores (as mesmas em todos os painéis).
 * Cor = situação (vermelho atrasado, amarelo até 3 dias, verde em dia, cinza sem prazo); a cor da área só marca o painel.
 */

export type Area = "diretoria" | "fabrica" | "estoque" | "logistica" | "pintura";

export const AREAS: Record<Area, { nome: string; cor: string; icone: LucideIcon; href: string }> = {
  diretoria: { nome: "Diretoria", cor: "#5b8def", icone: BarChart3, href: "/painel/diretoria" },
  fabrica: { nome: "Fábrica", cor: "#a78bfa", icone: Factory, href: "/painel/fabrica" },
  estoque: { nome: "Estoque", cor: "#22b8cf", icone: Package, href: "/painel/estoque" },
  logistica: { nome: "Logística", cor: "#fb923c", icone: Truck, href: "/painel/logistica" },
  pintura: { nome: "Pintura", cor: "#f472b6", icone: PaintBucket, href: "/painel/pintura" },
};

export type Tom = "perigo" | "alerta" | "ok" | "neutro";

const COR_TOM: Record<Tom, string> = {
  perigo: "#ff6b6b",
  alerta: "#fbbf24",
  ok: "#34d399",
  neutro: "#8b97ad",
};

const HORA = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", hour: "2-digit", minute: "2-digit" });

/** Moldura de todo painel: cabeçalho, conteúdo e legenda. Em TV (tela grande) ocupa a tela toda, sem rolar. */
export function Quadro({ area, titulo, subtitulo, children }: { area: Area; titulo: string; subtitulo?: ReactNode; children: ReactNode }) {
  const a = AREAS[area];
  const Icone = a.icone;
  return (
    <div className="flex min-h-dvh flex-col gap-4 px-6 py-5 xl:h-dvh xl:overflow-hidden xl:px-8">
      <header className="flex items-center gap-5 rounded-[14px] border border-borda bg-superficie px-5 py-3" style={{ borderTop: `4px solid ${a.cor}` }}>
        <Link href="/painel" title="Trocar de painel" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="MT Saneamento" className="logo-tema h-11 w-auto" />
        </Link>
        <span className="h-10 w-px bg-borda" aria-hidden />
        <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl" style={{ background: `${a.cor}26`, color: a.cor }}>
          <Icone className="size-7" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold tracking-[0.14em] uppercase" style={{ color: a.cor }}>
            Painel · {a.nome}
          </p>
          <h1 className="truncate text-3xl leading-tight font-bold">{titulo}</h1>
          {subtitulo ? <p className="truncate text-base text-texto-suave">{subtitulo}</p> : null}
        </div>
        <div className="shrink-0 text-right">
          <TelaTV />
          <p className="text-base text-texto-suave">{dataLonga(hojeCuiaba())}</p>
        </div>
        {/* Sair do painel (Victor, 14/12/2026): volta ao sistema. */}
        <Link
          href="/"
          title="Sair do painel"
          className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl border border-borda px-4 text-base font-semibold text-texto-suave hover:bg-superficie-2 hover:text-texto"
        >
          <LogOut className="size-5" aria-hidden />
          Sair
        </Link>
      </header>
      <main className="flex min-h-0 flex-1 flex-col gap-4">{children}</main>
      <Legenda />
    </div>
  );
}

function Legenda() {
  const itens: Array<[Tom, string]> = [
    ["perigo", "Atrasado"],
    ["alerta", "Vence em até 3 dias"],
    ["ok", "No prazo"],
    ["neutro", "Sem prazo"],
  ];
  return (
    <footer className="flex flex-wrap items-center gap-x-6 gap-y-1 text-base text-texto-suave">
      {itens.map(([t, r]) => (
        <span key={t} className="inline-flex items-center gap-2">
          <span className="size-3.5 rounded-full" style={{ background: COR_TOM[t] }} aria-hidden />
          {r}
        </span>
      ))}
      <span className="ml-auto">
        Atualiza sozinho a cada minuto · dados de {HORA.format(new Date())}
      </span>
    </footer>
  );
}

/** Faixa de 4 números (mesmo tamanho em todos os painéis). */
export function Indicadores({ children }: { children: ReactNode }) {
  return <div className="grid shrink-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>;
}

export function Indicador({ rotulo, valor, detalhe, tom }: { rotulo: string; valor: string; detalhe?: ReactNode; tom?: Tom }) {
  const cor = tom ? COR_TOM[tom] : undefined;
  return (
    <div className="relative overflow-hidden rounded-[14px] border border-borda bg-superficie px-5 py-4">
      <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: cor ?? "var(--borda-forte)" }} aria-hidden />
      <p className="text-lg font-semibold text-texto-suave">{rotulo}</p>
      <p className="num mt-0.5 text-5xl leading-none font-bold tracking-tight" style={cor ? { color: cor } : undefined}>
        {valor}
      </p>
      {detalhe ? <p className="mt-2 truncate text-base text-texto-suave">{detalhe}</p> : null}
    </div>
  );
}

/** Caixa com título (mesmo estilo em todos os painéis). */
export function Bloco({ titulo, extra, children, className }: { titulo: string; extra?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx("flex min-h-0 flex-col rounded-[14px] border border-borda bg-superficie", className)}>
      <div className="flex shrink-0 items-baseline justify-between gap-3 px-5 pt-4 pb-2">
        <h2 className="text-xl font-bold">{titulo}</h2>
        {extra ? <span className="num text-lg font-semibold text-texto-suave">{extra}</span> : null}
      </div>
      <div className="min-h-0 flex-1 overflow-hidden px-5 pb-4">{children}</div>
    </section>
  );
}

/* --------------------------------------------------------------- Prazo e etapa */

export function tomDoPrazo(prazo: string | null): Tom {
  const u = urgencia(prazo);
  return u === "atrasado" ? "perigo" : u === "hoje" || u === "semana" ? "alerta" : u === "normal" ? "ok" : "neutro";
}

/** "Atrasado 3 dias", "Entrega hoje", "Amanhã", "Em 2 dias", "12/12", "Sem prazo". */
export function textoPrazo(prazo: string | null): string {
  if (!prazo) return "Sem prazo";
  const d = diasAte(prazo);
  const [, m, dia] = prazo.split("-");
  if (d < 0) return `Atrasado ${-d} ${d === -1 ? "dia" : "dias"}`;
  if (d === 0) return "Entrega hoje";
  if (d === 1) return "Amanhã";
  if (d <= 3) return `Em ${d} dias`;
  return `Entrega ${dia}/${m}`;
}

export function SeloPrazo({ prazo }: { prazo: string | null }) {
  const cor = COR_TOM[tomDoPrazo(prazo)];
  return (
    <span className="num inline-flex shrink-0 items-center rounded-lg px-2.5 py-0.5 text-lg font-bold" style={{ background: `${cor}22`, color: cor }}>
      {textoPrazo(prazo)}
    </span>
  );
}

const TRILHA: Etapa[] = ["VENDIDO", "CONFERENCIA", "FABRICACAO", "PALETIZADO", "ENVIADO"];

/** Onde o pedido está: Vendido → Separação → Fabricação → Paletização → Enviado. */
export function TrilhaEtapas({ etapa }: { etapa: Etapa }) {
  const atual = etapa === "ENTREGUE" ? TRILHA.length - 1 : etapa === "PAGO" || etapa === "CONFIRMADO" ? 3 : TRILHA.indexOf(etapa);
  return (
    <div className="flex items-center gap-3">
      <div className="flex flex-1 gap-1" aria-hidden>
        {TRILHA.map((e, i) => (
          <span key={e} className={cx("h-2 flex-1 rounded-full", i <= atual ? "bg-marca" : "bg-superficie-2")} />
        ))}
      </div>
      <span className="shrink-0 text-base font-semibold text-marca">{NOME_ETAPA[etapa]}</span>
    </div>
  );
}

/* --------------------------------------------------------------- Colunas por prazo */

const RAIAS: Array<{ chave: string; titulo: string; tom: Tom; urgencias: Urgencia[] }> = [
  { chave: "atrasado", titulo: "Atrasados", tom: "perigo", urgencias: ["atrasado"] },
  { chave: "breve", titulo: "Próximos 3 dias", tom: "alerta", urgencias: ["hoje", "semana"] },
  { chave: "normal", titulo: "No prazo", tom: "ok", urgencias: ["normal"] },
  { chave: "sem", titulo: "Sem prazo", tom: "neutro", urgencias: ["sem-prazo"] },
];

/**
 * Pedidos em 4 colunas pelo prazo de entrega; em cada coluna, o prazo mais cedo em cima (a lista já vem ordenada).
 * Cabem `maximo` cartões por coluna; o resto vira "+ N pedidos".
 */
export function ColunasPorPrazo({
  pedidos,
  conteudo,
  maximo = 4,
  vazio,
}: {
  pedidos: PedidoPainel[];
  conteudo: (p: PedidoPainel) => ReactNode;
  maximo?: number;
  vazio: string;
}) {
  if (pedidos.length === 0) return <TudoEmDia texto={vazio} />;
  return (
    <div className="grid min-h-0 flex-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {RAIAS.map((r) => {
        const lista = pedidos.filter((p) => r.urgencias.includes(urgencia(p.prazo_entrega)));
        const cor = COR_TOM[r.tom];
        return (
          <section key={r.chave} className="flex min-h-0 flex-col rounded-[14px] border border-borda bg-superficie/60">
            <div className="flex shrink-0 items-center gap-3 rounded-t-[14px] px-4 py-3" style={{ background: `${cor}1f` }}>
              <span className="size-3.5 rounded-full" style={{ background: cor }} aria-hidden />
              <h2 className="flex-1 text-xl font-bold">{r.titulo}</h2>
              <span className="num min-w-10 rounded-full px-3 py-0.5 text-center text-xl font-bold" style={{ background: cor, color: "#0b1220" }}>
                {lista.length}
              </span>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-3">
              {lista.length === 0 ? (
                <p className="py-6 text-center text-lg text-texto-suave">Nenhum</p>
              ) : (
                <>
                  {lista.slice(0, maximo).map((p) => (
                    <article key={p.id} className="relative shrink-0 overflow-hidden rounded-xl border border-borda bg-superficie p-4 pl-5">
                      <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: cor }} aria-hidden />
                      <div className="flex items-start justify-between gap-2">
                        <p className="num text-2xl leading-tight font-bold">Pedido {p.numero}</p>
                        <SeloPrazo prazo={p.prazo_entrega} />
                      </div>
                      <p className="mt-0.5 truncate text-lg text-texto-suave">{p.cliente}</p>
                      <div className="mt-2">
                        <TrilhaEtapas etapa={p.etapa} />
                      </div>
                      {conteudo(p)}
                    </article>
                  ))}
                  {lista.length > maximo ? (
                    <p className="shrink-0 rounded-xl border border-dashed border-borda-forte py-2 text-center text-lg font-semibold text-texto-suave">
                      + {lista.length - maximo} {lista.length - maximo === 1 ? "pedido" : "pedidos"}
                    </p>
                  ) : null}
                </>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

const SITUACAO: Record<ItemPainel["situacao"], string> = {
  PENDENTE: "A definir",
  ESTOQUE: "Estoque",
  ENCOMENDAR: "Encomendar",
  FABRICAR: "Fábrica",
};

/** Itens do pedido (no máximo `maximo` linhas; o resto vira "+ N itens"). */
export function ItensDoPedido({ itens, maximo = 4, mostrarSituacao }: { itens: ItemPainel[]; maximo?: number; mostrarSituacao?: boolean }) {
  return (
    <ul className="mt-3 space-y-1 border-t border-borda pt-2">
      {itens.slice(0, maximo).map((it, i) => (
        <li key={i} className="flex items-baseline gap-2 text-base">
          <span className="num w-16 shrink-0 text-right text-lg font-bold">
            {qtd(it.quantidade)}
            <span className="ml-0.5 text-xs font-semibold text-texto-suave">{it.unidade}</span>
          </span>
          <span className="line-clamp-2 min-w-0 flex-1 leading-snug">{it.descricao}</span>
          {mostrarSituacao ? <span className="shrink-0 text-sm font-semibold text-texto-suave">{SITUACAO[it.situacao]}</span> : null}
        </li>
      ))}
      {itens.length > maximo ? (
        <li className="pl-[4.5rem] text-base font-semibold text-texto-suave">
          + {itens.length - maximo} {itens.length - maximo === 1 ? "item" : "itens"}
        </li>
      ) : null}
    </ul>
  );
}

export function TudoEmDia({ texto }: { texto: string }) {
  return (
    <div className="flex min-h-64 flex-1 flex-col items-center justify-center gap-3 rounded-[14px] border border-borda bg-superficie text-center">
      <CheckCircle2 className="size-16" style={{ color: COR_TOM.ok }} aria-hidden />
      <p className="text-2xl font-semibold">{texto}</p>
    </div>
  );
}

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-lg text-texto-suave">{children}</p>;
}

export function SemPermissao() {
  return (
    <Vazio>
      Este usuário não tem permissão para ver este painel. Entre com um usuário do setor (ou &quot;Só leitura&quot;).
    </Vazio>
  );
}

/** Luz de situação de uma área: vermelho se há atraso, amarelo se algo vence em 3 dias, verde se em dia. */
export function corDoTom(t: Tom): string {
  return COR_TOM[t];
}

/* --------------------------------------------------------------- Colunas por fase (Victor, 14/12/2026) */

/**
 * Uma coluna por fase do trabalho do setor (ex.: Para separar · Para paletizar). Dentro, o prazo mais cedo em cima;
 * a faixa do cartão tem a cor do prazo (vermelho atrasado, amarelo até 3 dias…). O que não cabe vira "+ N pedidos".
 */
export function ColunaFase({
  titulo,
  pedidos,
  conteudo,
  maximo = 4,
  vazio = "Nada aqui",
  destaque,
}: {
  titulo: string;
  pedidos: PedidoPainel[];
  conteudo?: (p: PedidoPainel) => ReactNode;
  maximo?: number;
  vazio?: string;
  destaque?: boolean;
}) {
  const atrasados = pedidos.filter((p) => urgencia(p.prazo_entrega) === "atrasado").length;
  return (
    <section className={cx("flex min-h-0 flex-col rounded-[14px] border bg-superficie/60", destaque ? "border-borda-forte" : "border-borda")}>
      <div className="flex shrink-0 items-center gap-3 rounded-t-[14px] bg-superficie px-4 py-3">
        <h2 className="flex-1 text-2xl font-bold">{titulo}</h2>
        {atrasados > 0 ? (
          <span className="num rounded-full px-3 py-0.5 text-lg font-bold" style={{ background: `${COR_TOM.perigo}22`, color: COR_TOM.perigo }}>
            {atrasados} atrasado{atrasados > 1 ? "s" : ""}
          </span>
        ) : null}
        <span className="num min-w-12 rounded-full bg-marca px-3 py-0.5 text-center text-2xl font-bold text-white">{pedidos.length}</span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-3">
        {pedidos.length === 0 ? (
          <p className="py-8 text-center text-xl text-texto-suave">{vazio}</p>
        ) : (
          <>
            {pedidos.slice(0, maximo).map((p) => {
              const cor = COR_TOM[tomDoPrazo(p.prazo_entrega)];
              return (
                <article key={p.id} className="relative shrink-0 overflow-hidden rounded-xl border border-borda bg-superficie p-4 pl-5">
                  <span className="absolute inset-y-0 left-0 w-2" style={{ background: cor }} aria-hidden />
                  <div className="flex items-start justify-between gap-2">
                    <p className="num text-2xl leading-tight font-bold">Pedido {p.numero}</p>
                    <SeloPrazo prazo={p.prazo_entrega} />
                  </div>
                  <p className="mt-0.5 truncate text-lg text-texto-suave">{p.cliente}</p>
                  {conteudo ? conteudo(p) : null}
                </article>
              );
            })}
            {pedidos.length > maximo ? (
              <p className="shrink-0 rounded-xl border border-dashed border-borda-forte py-2 text-center text-lg font-semibold text-texto-suave">
                + {pedidos.length - maximo} {pedidos.length - maximo === 1 ? "pedido" : "pedidos"}
              </p>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}

/** Linha de envio: destino, transportadora e NF (o que tiver). */
export function DadosEnvio({ p }: { p: PedidoPainel }) {
  const partes = [p.destino, p.transportadora, p.nota_fiscal ? `NF ${p.nota_fiscal}` : null].filter(Boolean);
  if (!partes.length) return <p className="mt-2 text-base font-semibold" style={{ color: COR_TOM.alerta }}>Sem destino informado</p>;
  return <p className="mt-2 truncate text-lg font-semibold">{partes.join(" · ")}</p>;
}
