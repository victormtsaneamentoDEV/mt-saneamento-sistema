"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { cx } from "./ui";

interface Opcao {
  valor: string;
  rotulo: string;
}

/** Busca com espera curta (não consulta a cada tecla) + chips de filtro + categoria. */
export function BuscaEstoque({
  filtros,
  categorias,
  marcas = [],
}: {
  filtros: Opcao[];
  categorias: Array<{ id: number; nome: string }>;
  marcas?: Array<{ id: number; nome: string }>;
}) {
  const router = useRouter();
  const caminho = usePathname();
  const params = useSearchParams();
  const [termo, setTermo] = useState(params.get("q") ?? "");
  const [carregando, iniciar] = useTransition();
  const filtroAtual = params.get("filtro") ?? "";
  const categoriaAtual = params.get("cat") ?? "";
  const marcaAtual = params.get("marca") ?? "";

  function urlCom(muda: Record<string, string>) {
    const p = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(muda)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    p.delete("p");
    const s = p.toString();
    return s ? `${caminho}?${s}` : caminho;
  }

  useEffect(() => {
    if (termo === (params.get("q") ?? "")) return;
    const t = setTimeout(() => iniciar(() => router.replace(urlCom({ q: termo.trim() }))), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [termo]);

  return (
    <div className="mb-4 space-y-3">
      <label className="relative block">
        <span className="sr-only">Buscar</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-texto-suave" aria-hidden />
        <input
          type="search"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          placeholder="Código, descrição, DN ou categoria"
          className={cx(
            "min-h-12 w-full rounded-xl border border-borda bg-superficie pl-10 pr-3 text-base outline-none",
            "focus:border-marca focus:ring-2 focus:ring-marca/25",
            carregando && "opacity-70",
          )}
          enterKeyHint="search"
        />
      </label>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {[{ valor: "", rotulo: "Todos" }, ...filtros].map((f) => {
          const on = filtroAtual === f.valor;
          return (
            <Link
              key={f.valor || "todos"}
              href={urlCom({ filtro: f.valor })}
              replace
              aria-current={on ? "true" : undefined}
              className={cx(
                "shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium",
                on ? "border-marca bg-marca text-sobre-marca" : "border-borda bg-superficie text-texto",
              )}
            >
              {f.rotulo}
            </Link>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-2">
      <label className="block">
        <span className="sr-only">Marca</span>
        <select
          value={marcaAtual}
          onChange={(e) => iniciar(() => router.replace(urlCom({ marca: e.target.value })))}
          className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-3 text-sm"
        >
          <option value="">Todas as marcas</option>
          {marcas.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nome}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="sr-only">Categoria</span>
        <select
          value={categoriaAtual}
          onChange={(e) => iniciar(() => router.replace(urlCom({ cat: e.target.value })))}
          className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-3 text-sm"
        >
          <option value="">Todas as categorias</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
      </label>
      </div>
    </div>
  );
}
