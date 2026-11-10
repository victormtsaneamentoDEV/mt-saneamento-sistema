/**
 * Gráficos simples em HTML/CSS (sem biblioteca): uma série, uma cor (marca), barras finas com ponta
 * arredondada, valor aparece ao passar o mouse/tocar (e fica num title para leitor de tela).
 * Texto sempre nas cores de texto, nunca na cor da barra.
 */
import { cx } from "./ui";

export interface Barra {
  rotulo: string;
  valor: number;
  /** Texto do valor (já formatado). */
  texto: string;
  destaque?: boolean;
}

/** Barras verticais (ex.: vendas por mês). */
export function BarrasVerticais({ dados, titulo, rotuloDestaque }: { dados: Barra[]; titulo: string; rotuloDestaque?: string }) {
  const max = Math.max(...dados.map((d) => d.valor), 0);
  return (
    <figure>
      <figcaption className="sr-only">{titulo}</figcaption>
      <div className="flex h-40 items-end gap-[2px] border-b border-borda" role="list" aria-label={titulo}>
        {dados.map((d) => (
          <div
            key={d.rotulo}
            role="listitem"
            tabIndex={0}
            aria-label={`${d.rotulo}: ${d.texto}`}
            title={`${d.rotulo}: ${d.texto}`}
            className="group relative flex h-full flex-1 items-end justify-center outline-none"
          >
            <div
              className={cx("w-full max-w-7 rounded-t-[4px] transition", d.destaque ? "bg-marca" : "bg-marca/45 group-hover:bg-marca/70 group-focus:bg-marca/70")}
              style={{ height: max > 0 ? `${Math.max((d.valor / max) * 100, d.valor > 0 ? 2 : 0)}%` : "0%" }}
            />
            <span className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-md bg-texto px-2 py-1 text-xs text-fundo shadow group-hover:block group-focus:block">
              {d.rotulo}: {d.texto}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-[2px]" aria-hidden>
        {dados.map((d, i) => (
          <span key={d.rotulo} className={cx("flex-1 text-center text-[10px] text-texto-suave", i % 2 === 1 && dados.length > 8 && "max-sm:invisible")}>
            {d.rotulo}
          </span>
        ))}
      </div>
      {rotuloDestaque ? <p className="mt-1 text-xs text-texto-suave">{rotuloDestaque}</p> : null}
    </figure>
  );
}

/** Barras horizontais com rótulo e valor (ex.: categorias, vendedores, etapas). */
export function BarrasHorizontais({ dados, titulo }: { dados: Barra[]; titulo: string }) {
  const max = Math.max(...dados.map((d) => d.valor), 0);
  return (
    <ul className="space-y-2.5" aria-label={titulo}>
      {dados.map((d) => (
        <li key={d.rotulo} title={`${d.rotulo}: ${d.texto}`}>
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="truncate">{d.rotulo}</span>
            <span className="num shrink-0 font-semibold">{d.texto}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-superficie-2">
            <div className="h-2 rounded-full bg-marca" style={{ width: max > 0 ? `${Math.max((d.valor / max) * 100, d.valor > 0 ? 1.5 : 0)}%` : "0%" }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
