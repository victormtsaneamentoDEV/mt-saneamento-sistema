"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

/** Busca enquanto digita (atualiza a URL; o servidor responde). */
export function CampoBusca({ inicial }: { inicial: string }) {
  const [termo, setTermo] = useState(inicial);
  const router = useRouter();
  useEffect(() => {
    if (termo.trim() === inicial) return;
    const t = setTimeout(() => router.replace(`/busca?q=${encodeURIComponent(termo.trim())}`), 300);
    return () => clearTimeout(t);
  }, [termo, inicial, router]);
  return (
    <label className="relative block">
      <span className="sr-only">Buscar em tudo</span>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-texto-suave" aria-hidden />
      <input
        type="search"
        autoFocus
        value={termo}
        onChange={(e) => setTermo(e.target.value)}
        placeholder="Produto, nº de orçamento/pedido ou cliente"
        enterKeyHint="search"
        className="min-h-12 w-full rounded-xl border border-borda bg-superficie pl-10 pr-3 text-base outline-none focus:border-marca focus:ring-2 focus:ring-marca/25"
      />
    </label>
  );
}
