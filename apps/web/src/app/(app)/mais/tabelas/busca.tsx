"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { cx } from "@/components/ui";

export function BuscaPreco() {
  const router = useRouter();
  const caminho = usePathname();
  const params = useSearchParams();
  const [termo, setTermo] = useState(params.get("q") ?? "");
  const [carregando, iniciar] = useTransition();
  useEffect(() => {
    if (termo === (params.get("q") ?? "")) return;
    const t = setTimeout(
      () =>
        iniciar(() =>
          router.replace(
            termo.trim()
              ? `${caminho}?q=${encodeURIComponent(termo.trim())}`
              : caminho,
            { scroll: false },
          ),
        ),
      350,
    );
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [termo]);
  return (
    <label className="relative block">
      <span className="sr-only">Buscar preço</span>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-texto-suave"
        aria-hidden
      />
      <input
        type="search"
        value={termo}
        onChange={(e) => setTermo(e.target.value)}
        placeholder="Código SAP ou descrição (ex.: TK9 100, R23 GTW 150)"
        className={cx(
          "min-h-12 w-full rounded-xl border border-borda bg-superficie pl-10 pr-3 text-base outline-none focus:border-marca focus:ring-2 focus:ring-marca/25",
          carregando && "opacity-70",
        )}
      />
    </label>
  );
}
