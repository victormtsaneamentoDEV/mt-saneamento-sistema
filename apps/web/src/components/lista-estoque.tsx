import Link from "next/link";
import { ChevronRight, TriangleAlert } from "lucide-react";
import type { ItemEstoque } from "@/lib/estoque";
import { moeda, qtd } from "@/lib/formato";
import { SeloStatus } from "./selo-status";

function porMarca(item: ItemEstoque): Array<[string, number]> {
  const pm = (item.por_marca ?? {}) as Record<string, number>;
  return Object.entries(pm);
}

export function ListaEstoque({ itens, veCusto }: { itens: ItemEstoque[]; veCusto: boolean }) {
  if (!itens.length) {
    return <p className="rounded-2xl border border-dashed border-borda p-8 text-center text-sm text-texto-suave">Nada encontrado.</p>;
  }
  return (
    <ul className="divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-superficie">
      {itens.map((i) => (
        <li key={i.id}>
          <Link href={`/estoque/${encodeURIComponent(i.codigo ?? "")}`} className="flex items-center gap-3 px-4 py-3 hover:bg-superficie-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{i.descricao}</p>
              <p className="truncate text-xs text-texto-suave">
                {i.categoria} · {i.codigo}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <SeloStatus status={i.status} />
                {i.tem_marca_negativa && i.status !== "NEGATIVO" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-perigo-fundo px-2 py-0.5 text-xs font-semibold text-perigo">
                    <TriangleAlert className="size-3" aria-hidden /> Marca negativa
                  </span>
                ) : null}
                {i.em_revisao ? <span className="rounded-full bg-superficie-2 px-2 py-0.5 text-xs text-texto-suave">Em revisão</span> : null}
                {porMarca(i).map(([m, q]) => (
                  <span key={m} className={`num text-xs ${q < 0 ? "font-semibold text-perigo" : "text-texto-suave"}`}>
                    {m}: {qtd(q)}
                  </span>
                ))}
              </div>
            </div>
            <div className="text-right">
              <p className="num text-lg font-bold leading-tight">{qtd(i.saldo)}</p>
              <p className="text-xs text-texto-suave">{i.unidade}</p>
              {veCusto ? <p className="num text-xs text-texto-suave">{i.valor_unitario === null ? "sem valor" : moeda(i.valor_total)}</p> : null}
            </div>
            <ChevronRight className="size-4 shrink-0 text-texto-suave" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Paginacao({ pagina, paginas, total, href }: { pagina: number; paginas: number; total: number; href: (p: number) => string }) {
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-texto-suave">
      <span className="num">
        {qtd(total)} {total === 1 ? "produto" : "produtos"}
      </span>
      {paginas > 1 ? (
        <div className="flex items-center gap-2">
          {pagina > 1 ? (
            <Link className="rounded-lg border border-borda bg-superficie px-3 py-2 font-medium text-texto" href={href(pagina - 1)}>
              Anterior
            </Link>
          ) : null}
          <span className="num">
            {pagina}/{paginas}
          </span>
          {pagina < paginas ? (
            <Link className="rounded-lg border border-borda bg-superficie px-3 py-2 font-medium text-texto" href={href(pagina + 1)}>
              Próxima
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
