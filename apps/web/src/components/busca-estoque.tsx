"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ChevronDown, Search } from "lucide-react";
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
  const categoriasAtuais = idsDe(params.get("cat"));
  const marcasAtuais = idsDe(params.get("marca"));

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
        <CaixasSelecao
          rotulo="Marca"
          todos="Todas as marcas"
          opcoes={marcas}
          marcados={marcasAtuais}
          aoMudar={(ids) => iniciar(() => router.replace(urlCom({ marca: ids.join(",") })))}
        />
        <CaixasSelecao
          rotulo="Categoria"
          todos="Todas as categorias"
          opcoes={categorias}
          marcados={categoriasAtuais}
          aoMudar={(ids) => iniciar(() => router.replace(urlCom({ cat: ids.join(",") })))}
          busca
        />
      </div>
    </div>
  );
}

function idsDe(v: string | null): number[] {
  return [...new Set((v ?? "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0))];
}

/**
 * Caixa de seleção com várias opções marcáveis (Victor, 23/11/2026: marcas e categorias "como uma caixa de seleção").
 * Nada marcado = todas. Cada marcação já filtra a lista; fecha ao clicar fora ou com Esc.
 */
function CaixasSelecao({
  rotulo,
  todos,
  opcoes,
  marcados,
  aoMudar,
  busca = false,
}: {
  rotulo: string;
  todos: string;
  opcoes: Array<{ id: number; nome: string }>;
  marcados: number[];
  aoMudar: (ids: number[]) => void;
  busca?: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const [sel, setSel] = useState<number[]>(marcados);
  const [filtro, setFiltro] = useState("");
  const caixa = useRef<HTMLDivElement>(null);
  const chave = marcados.join(",");

  // Acompanha a URL (voltar do navegador, "Todos" etc.).
  useEffect(() => setSel(marcados), [chave]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (caixa.current && !caixa.current.contains(e.target as Node)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);

  function trocar(ids: number[]) {
    setSel(ids);
    aoMudar(ids);
  }

  const nomes = opcoes.filter((o) => sel.includes(o.id)).map((o) => o.nome);
  const resumo = !nomes.length ? todos : nomes.length <= 2 ? nomes.join(", ") : `${nomes.length} ${rotulo === "Marca" ? "marcas" : "categorias"}`;
  const termo = filtro.trim().toLowerCase();
  const visiveis = termo ? opcoes.filter((o) => o.nome.toLowerCase().includes(termo)) : opcoes;

  return (
    <div ref={caixa} className="relative">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        aria-haspopup="listbox"
        aria-label={`${rotulo}: ${resumo}`}
        className={cx(
          "flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border bg-superficie px-3 text-left text-sm",
          nomes.length ? "border-marca" : "border-borda",
        )}
      >
        <span className="truncate">{resumo}</span>
        <ChevronDown className={cx("size-4 shrink-0 text-texto-suave transition-transform", aberto && "rotate-180")} aria-hidden />
      </button>
      {aberto ? (
        <div
          role="listbox"
          aria-multiselectable="true"
          aria-label={rotulo}
          className="absolute left-0 right-0 z-30 mt-1 max-h-80 overflow-y-auto rounded-xl border border-borda bg-superficie p-1 shadow-lg sm:min-w-64"
        >
          {busca ? (
            <input
              type="search"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              placeholder={`Procurar ${rotulo.toLowerCase()}`}
              aria-label={`Procurar ${rotulo.toLowerCase()}`}
              className="mb-1 min-h-10 w-full rounded-lg border border-borda bg-superficie px-2 text-sm"
              autoFocus
            />
          ) : null}
          <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm font-medium hover:bg-superficie-2">
            <input type="checkbox" className="size-4 accent-[var(--marca)]" checked={!sel.length} onChange={() => trocar([])} />
            {todos}
          </label>
          {visiveis.map((o) => {
            const on = sel.includes(o.id);
            return (
              <label key={o.id} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm hover:bg-superficie-2">
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--marca)]"
                  checked={on}
                  onChange={() => trocar(on ? sel.filter((x) => x !== o.id) : [...sel, o.id])}
                />
                {o.nome}
              </label>
            );
          })}
          {!visiveis.length ? <p className="px-2 py-2 text-sm text-texto-suave">Nada encontrado.</p> : null}
        </div>
      ) : null}
    </div>
  );
}
