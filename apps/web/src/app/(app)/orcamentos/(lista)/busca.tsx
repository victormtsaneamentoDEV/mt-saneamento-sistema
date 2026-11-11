"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";

export function BuscaOrcamentos() {
  const router = useRouter();
  const caminho = usePathname();
  const params = useSearchParams();
  const [termo, setTermo] = useState(params.get("q") ?? "");
  useEffect(() => {
    if (termo === (params.get("q") ?? "")) return;
    const t = setTimeout(() => {
      const p = new URLSearchParams(params.toString());
      if (termo.trim()) p.set("q", termo.trim());
      else p.delete("q");
      router.replace(`${caminho}${p.size ? `?${p}` : ""}`, { scroll: false });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [termo]);
  return (
    <label className="relative mb-3 block">
      <span className="sr-only">Buscar orçamento</span>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-texto-suave" aria-hidden />
      <input
        type="search"
        value={termo}
        onChange={(e) => setTermo(e.target.value)}
        placeholder="Cliente ou número da proposta"
        className="min-h-12 w-full rounded-xl border border-borda bg-superficie pl-10 pr-3 text-base outline-none focus:border-marca focus:ring-2 focus:ring-marca/25"
      />
    </label>
  );
}
