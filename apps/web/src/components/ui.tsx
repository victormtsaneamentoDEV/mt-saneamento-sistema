import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cx(...c: Array<string | false | null | undefined>) {
  return c.filter(Boolean).join(" ");
}

/** Iniciais do nome para o avatar ("Victor Gomes" → "VG"). */
export function iniciais(nome: string): string {
  const p = nome.trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1]![0] : (p[0]?.[1] ?? ""))).toUpperCase();
}

export function Cartao({ className, ...p }: ComponentProps<"div">) {
  // Fundo branco só quando não veio outra cor (senão "bg-superficie" ganha de "bg-marca" e o cartão azul some).
  const temFundo = /(^|\s)bg-/.test(className ?? "");
  return <div className={cx("rounded-[10px] border border-borda", !temFundo && "bg-superficie", className)} {...p} />;
}

/**
 * Painel com cabeçalho (título à esquerda, contagem/ação à direita) — o mesmo do Início (prévia aprovada em 30/11/2026).
 */
export function Painel({
  titulo,
  extra,
  className,
  children,
}: {
  titulo: ReactNode;
  extra?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cx("min-w-0 rounded-[10px] border border-borda bg-superficie", className)}>
      <div className="flex items-center justify-between gap-2 border-b border-borda px-4 py-3.5 md:px-[18px]">
        <h2 className="text-[17px] font-semibold">{titulo}</h2>
        {extra ? <div className="num shrink-0 text-[13px] text-texto-suave">{extra}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** Abas da tela (Itens, Cliente, Resultado…): faixa com a aba ativa cheia na cor da marca. */
export function Abas({
  rotulo,
  itens,
}: {
  rotulo: string;
  itens: Array<{ href: string; rotulo: ReactNode; ativa: boolean; extra?: ReactNode }>;
}) {
  return (
    <nav aria-label={rotulo} className="mb-4 flex gap-1 overflow-x-auto rounded-full border border-borda bg-superficie p-1 [scrollbar-width:none]">
      {itens.map((x) => (
        <Link
          key={x.href}
          href={x.href}
          replace
          scroll={false}
          aria-current={x.ativa ? "page" : undefined}
          className={cx(
            "inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors",
            x.ativa ? "bg-marca text-sobre-marca" : "text-texto-suave hover:bg-superficie-2 hover:text-texto",
          )}
        >
          {x.rotulo}
          {x.extra}
        </Link>
      ))}
    </nav>
  );
}

/** Pílula de filtro (Meus/Todos, etapas…): a ativa fica cheia na cor da marca. */
export function Pilula({ href, ativa, children, replace = true }: { href: string; ativa: boolean; children: ReactNode; replace?: boolean }) {
  return (
    <Link
      href={href}
      replace={replace}
      aria-current={ativa ? "true" : undefined}
      className={cx(
        "inline-flex min-h-9 items-center rounded-full border px-3.5 text-sm font-medium transition-colors",
        ativa ? "border-marca bg-marca text-sobre-marca" : "border-borda bg-superficie hover:border-epoxi hover:text-epoxi",
      )}
    >
      {children}
    </Link>
  );
}

const estilosBotao = {
  primario: "bg-marca text-sobre-marca hover:bg-marca-forte",
  secundario: "border border-borda-forte bg-superficie text-texto hover:bg-superficie-2",
  perigo: "bg-perigo text-white hover:opacity-90",
};

export function Botao({
  variante = "primario",
  className,
  ...p
}: ComponentProps<"button"> & { variante?: keyof typeof estilosBotao }) {
  return (
    <button
      className={cx(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition active:scale-[0.98]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:opacity-60",
        estilosBotao[variante],
        className,
      )}
      {...p}
    />
  );
}

export function Campo({
  rotulo,
  erro,
  ajuda,
  id,
  className,
  ...p
}: ComponentProps<"input"> & { rotulo: string; erro?: string; ajuda?: string }) {
  const nome = id ?? p.name;
  return (
    <label htmlFor={nome} className="block">
      <span className="mb-1 block text-sm font-medium">{rotulo}</span>
      <input
        id={nome}
        className={cx(
          "min-h-11 w-full rounded-xl border bg-superficie px-3 text-base outline-none transition",
          "focus:border-marca focus:ring-2 focus:ring-marca/25",
          erro ? "border-perigo" : "border-borda-forte",
          className,
        )}
        aria-invalid={erro ? true : undefined}
        {...p}
      />
      {erro ? (
        <span className="mt-1 block text-sm text-perigo">{erro}</span>
      ) : ajuda ? (
        <span className="mt-1 block text-sm text-texto-suave">{ajuda}</span>
      ) : null}
    </label>
  );
}

export function Aviso({ tipo = "info", children }: { tipo?: "info" | "erro" | "ok"; children: ReactNode }) {
  const cor =
    tipo === "erro" ? "bg-perigo-fundo text-perigo" : tipo === "ok" ? "bg-ok-fundo text-ok" : "border border-borda bg-superficie text-texto";
  return (
    <div role={tipo === "erro" ? "alert" : "status"} className={cx("rounded-[10px] px-4 py-3 text-sm", cor)}>
      {children}
    </div>
  );
}

export function Titulo({ children, voltar, acao, subtitulo }: { children: ReactNode; voltar?: string; acao?: ReactNode; subtitulo?: ReactNode }) {
  return (
    <div className="mb-5 flex items-center gap-2 md:mb-6">
      {voltar ? (
        <Link
          href={voltar}
          aria-label="Voltar"
          className="-ml-2 inline-flex size-10 items-center justify-center rounded-full text-texto-suave hover:bg-superficie-2"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      ) : null}
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold tracking-tight md:text-[28px]">{children}</h1>
        {subtitulo ? <p className="mt-0.5 text-sm text-texto-suave">{subtitulo}</p> : null}
      </div>
      {acao}
    </div>
  );
}
