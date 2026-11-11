import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cx(...c: Array<string | false | null | undefined>) {
  return c.filter(Boolean).join(" ");
}

export function Cartao({ className, ...p }: ComponentProps<"div">) {
  // Fundo branco só quando não veio outra cor (senão "bg-superficie" ganha de "bg-marca" e o cartão azul some).
  const temFundo = /(^|\s)bg-/.test(className ?? "");
  return <div className={cx("rounded-2xl border border-borda", !temFundo && "bg-superficie", className)} {...p} />;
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
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition active:scale-[0.98]",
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
    tipo === "erro" ? "bg-perigo-fundo text-perigo" : tipo === "ok" ? "bg-ok-fundo text-ok" : "bg-superficie-2 text-texto";
  return (
    <div role={tipo === "erro" ? "alert" : "status"} className={cx("rounded-xl px-3 py-2 text-sm", cor)}>
      {children}
    </div>
  );
}

export function Titulo({ children, voltar, acao }: { children: ReactNode; voltar?: string; acao?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-2">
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
      <h1 className="flex-1 text-xl font-bold tracking-tight">{children}</h1>
      {acao}
    </div>
  );
}
