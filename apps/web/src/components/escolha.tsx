"use client";

import { cx } from "./ui";

/** Grupo de botões grandes (melhor que select no celular). */
export function Escolha<T extends string | number>({
  rotulo,
  opcoes,
  valor,
  aoMudar,
  nome,
  colunas,
}: {
  rotulo: string;
  opcoes: Array<{ valor: T; rotulo: string; detalhe?: string; alerta?: boolean }>;
  valor: T | null;
  aoMudar: (v: T) => void;
  nome?: string;
  colunas?: number;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{rotulo}</legend>
      <div className={cx("grid gap-2", colunas === 2 ? "grid-cols-2" : colunas === 3 ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-3")}>
        {opcoes.map((o) => {
          const on = o.valor === valor;
          return (
            <button
              key={String(o.valor)}
              type="button"
              aria-pressed={on}
              onClick={() => aoMudar(o.valor)}
              className={cx(
                "min-h-12 rounded-xl border px-3 py-2 text-left text-sm transition",
                on ? "border-marca bg-marca text-sobre-marca" : "border-borda bg-superficie hover:bg-superficie-2",
              )}
            >
              <span className="block font-semibold">{o.rotulo}</span>
              {o.detalhe ? (
                <span className={cx("num block text-xs", on ? "opacity-90" : o.alerta ? "text-perigo" : "text-texto-suave")}>{o.detalhe}</span>
              ) : null}
            </button>
          );
        })}
      </div>
      {nome && valor !== null ? <input type="hidden" name={nome} value={String(valor)} /> : null}
    </fieldset>
  );
}
