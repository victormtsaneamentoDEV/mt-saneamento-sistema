import Link from "next/link";
import { ChevronRight, TriangleAlert } from "lucide-react";
import type { ItemEstoque } from "@/lib/estoque";
import { moeda, qtd } from "@/lib/formato";
import { SeloStatus } from "./selo-status";

function porMarca(item: ItemEstoque): Array<[string, number]> {
  const pm = (item.por_marca ?? {}) as Record<string, number>;
  return Object.entries(pm);
}

export function ListaEstoque({
  itens,
  veCusto,
  reservados = {},
}: {
  itens: ItemEstoque[];
  veCusto: boolean;
  reservados?: Record<string, number>;
}) {
  if (!itens.length) {
    return (
      <p className="rounded-2xl border border-dashed border-borda p-8 text-center text-sm text-texto-suave">
        Nada encontrado.
      </p>
    );
  }
  return (
    <>
      <TabelaEstoque itens={itens} veCusto={veCusto} reservados={reservados} />
      <ul className="divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-superficie md:hidden">
        {itens.map((i) => (
          <li key={i.id}>
            <Link
              href={`/estoque/${encodeURIComponent(i.codigo ?? "")}`}
              className="flex items-center gap-3 px-4 py-3 hover:bg-superficie-2"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{i.descricao}</p>
                <p className="truncate text-xs text-texto-suave">
                  {i.categoria} · {i.codigo}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <SeloStatus status={i.status} />
                  {i.tem_marca_negativa && i.status !== "NEGATIVO" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-perigo-fundo px-2 py-0.5 text-xs font-semibold text-perigo">
                      <TriangleAlert className="size-3" aria-hidden /> Marca
                      negativa
                    </span>
                  ) : null}
                  {i.em_revisao ? (
                    <span className="rounded-full bg-superficie-2 px-2 py-0.5 text-xs text-texto-suave">
                      Em revisão
                    </span>
                  ) : null}
                  {porMarca(i).map(([m, q]) => (
                    <span
                      key={m}
                      className={`num text-xs ${q < 0 ? "font-semibold text-perigo" : "text-texto-suave"}`}
                    >
                      {m}: {qtd(q)}
                    </span>
                  ))}
                </div>
              </div>
              <div className="text-right">
                <p className="num text-lg font-bold leading-tight">
                  {qtd(i.saldo)}
                </p>
                <p className="text-xs text-texto-suave">{i.unidade}</p>
                {veCusto ? (
                  <p className="num text-xs text-texto-suave">
                    {i.valor_unitario === null
                      ? "sem valor"
                      : moeda(i.valor_total)}
                  </p>
                ) : null}
              </div>
              <ChevronRight
                className="size-4 shrink-0 text-texto-suave"
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Computador: tabela com saldo por marca, reservado, disponível, mínimo, situação e valor. */
function TabelaEstoque({
  itens,
  veCusto,
  reservados,
}: {
  itens: ItemEstoque[];
  veCusto: boolean;
  reservados: Record<string, number>;
}) {
  const th = "px-3 py-3 text-xs font-semibold text-texto-suave";
  const td = "px-3 py-2.5 border-t border-borda";
  return (
    <div className="hidden overflow-x-auto rounded-2xl border border-borda bg-superficie md:block">
      <table className="w-full min-w-[900px] border-collapse text-sm">
        <thead>
          <tr className="text-left">
            <th className={`${th} pl-4`}>Código</th>
            <th className={th}>Descrição</th>
            <th className={th}>Por marca</th>
            <th className={`${th} text-right`}>Saldo</th>
            <th className={`${th} text-right`}>Reservado</th>
            <th className={`${th} text-right`}>Disponível</th>
            <th className={`${th} text-right`}>Mín.</th>
            <th className={th}>Situação</th>
            {veCusto ? (
              <th className={`${th} pr-4 text-right`}>Valor</th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {itens.map((i) => {
            const res = reservados[i.id ?? ""] ?? 0;
            const href = `/estoque/${encodeURIComponent(i.codigo ?? "")}`;
            return (
              <tr key={i.id} className="group hover:bg-superficie-2">
                <td className={`${td} pl-4 text-texto-suave`}>
                  <Link href={href} className="hover:underline">
                    {i.codigo}
                  </Link>
                </td>
                <td className={td}>
                  <Link
                    href={href}
                    className="block font-semibold group-hover:text-marca"
                  >
                    {i.descricao}
                  </Link>
                  <span className="text-xs text-texto-suave">
                    {i.categoria}
                  </span>
                </td>
                <td className={`${td} text-xs`}>
                  {porMarca(i).length ? (
                    porMarca(i).map(([m, q]) => (
                      <span
                        key={m}
                        className={`num mr-2 inline-block ${q < 0 ? "font-semibold text-perigo" : "text-texto-suave"}`}
                      >
                        {m} {qtd(q)}
                      </span>
                    ))
                  ) : (
                    <span className="text-texto-suave">—</span>
                  )}
                </td>
                <td className={`${td} num text-right font-semibold`}>
                  {qtd(i.saldo)}{" "}
                  <span className="text-xs font-normal text-texto-suave">
                    {i.unidade}
                  </span>
                </td>
                <td className={`${td} num text-right`}>
                  {res ? qtd(res) : <span className="text-texto-suave">—</span>}
                </td>
                <td className={`${td} num text-right font-semibold`}>
                  {qtd(Number(i.saldo ?? 0) - res)}
                </td>
                <td className={`${td} num text-right text-texto-suave`}>
                  {i.estoque_minimo === null ? "—" : qtd(i.estoque_minimo)}
                </td>
                <td className={td}>
                  <div className="flex flex-wrap gap-1">
                    <SeloStatus status={i.status} />
                    {i.tem_marca_negativa && i.status !== "NEGATIVO" ? (
                      <span className="rounded-full bg-perigo-fundo px-2 py-0.5 text-xs font-semibold text-perigo">
                        Marca negativa
                      </span>
                    ) : null}
                  </div>
                </td>
                {veCusto ? (
                  <td className={`${td} num pr-4 text-right`}>
                    {i.valor_unitario === null ? (
                      <span className="text-xs text-texto-suave">
                        sem valor
                      </span>
                    ) : (
                      moeda(i.valor_total)
                    )}
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function Paginacao({
  pagina,
  paginas,
  total,
  href,
}: {
  pagina: number;
  paginas: number;
  total: number;
  href: (p: number) => string;
}) {
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-texto-suave">
      <span className="num">
        {qtd(total)} {total === 1 ? "produto" : "produtos"}
      </span>
      {paginas > 1 ? (
        <div className="flex items-center gap-2">
          {pagina > 1 ? (
            <Link
              className="rounded-lg border border-borda bg-superficie px-3 py-2 font-medium text-texto"
              href={href(pagina - 1)}
            >
              Anterior
            </Link>
          ) : null}
          <span className="num">
            {pagina}/{paginas}
          </span>
          {pagina < paginas ? (
            <Link
              className="rounded-lg border border-borda bg-superficie px-3 py-2 font-medium text-texto"
              href={href(pagina + 1)}
            >
              Próxima
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
