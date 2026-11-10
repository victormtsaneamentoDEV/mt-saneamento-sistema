"use client";

import { useEffect, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { buscarProdutos, type ProdutoBusca } from "@/app/(app)/estoque/acoes";
import { qtd } from "@/lib/formato";
import { LeitorCodigo } from "./leitor-codigo";
import { cx } from "./ui";

/** Campo de busca de produto que mostra resultados enquanto digita. */
export function SeletorProduto({
  aoEscolher,
  placeholder = "Buscar produto (código, descrição, DN)",
  autoFocus,
}: {
  aoEscolher: (p: ProdutoBusca) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const [termo, setTermo] = useState("");
  const [lista, setLista] = useState<ProdutoBusca[]>([]);
  const [buscando, iniciar] = useTransition();

  useEffect(() => {
    const t = setTimeout(() => {
      if (termo.trim().length < 2) return setLista([]);
      iniciar(async () => setLista(await buscarProdutos(termo)));
    }, 250);
    return () => clearTimeout(t);
  }, [termo]);

  return (
    <div>
      <div className="flex gap-2">
        <label className="relative block flex-1">
          <span className="sr-only">Buscar produto</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-texto-suave"
            aria-hidden
          />
          <input
            type="search"
            value={termo}
            autoFocus={autoFocus}
            onChange={(e) => setTermo(e.target.value)}
            placeholder={placeholder}
            enterKeyHint="search"
            className={cx(
              "min-h-12 w-full rounded-xl border border-borda bg-superficie pl-10 pr-3 text-base outline-none",
              "focus:border-marca focus:ring-2 focus:ring-marca/25",
              buscando && "opacity-70",
            )}
          />
        </label>
        <LeitorCodigo
          rotulo=""
          className="w-12 shrink-0 px-0"
          aoLer={(texto) => {
            setTermo(texto);
            // Código lido igual ao de um produto: já escolhe.
            iniciar(async () => {
              const r = await buscarProdutos(texto);
              const exato = r.find(
                (p) => p.codigo.toLowerCase() === texto.toLowerCase(),
              );
              if (exato) {
                aoEscolher(exato);
                setTermo("");
                setLista([]);
              } else setLista(r);
            });
          }}
        />
      </div>
      {lista.length ? (
        <ul className="mt-2 divide-y divide-borda overflow-hidden rounded-xl border border-borda bg-superficie">
          {lista.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  aoEscolher(p);
                  setTermo("");
                  setLista([]);
                }}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-superficie-2"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {p.descricao}
                  </span>
                  <span className="block truncate text-xs text-texto-suave">
                    {p.codigo}
                  </span>
                </span>
                <span className="num text-sm font-semibold">
                  {qtd(p.saldo)}{" "}
                  <span className="text-xs font-normal text-texto-suave">
                    {p.unidade}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : termo.trim().length >= 2 && !buscando ? (
        <p className="mt-2 text-sm text-texto-suave">
          Nenhum produto encontrado.
        </p>
      ) : null}
    </div>
  );
}
