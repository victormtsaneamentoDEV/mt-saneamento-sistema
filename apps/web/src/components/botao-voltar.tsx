"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { enderecoParaVoltar, marcarParaRestaurar } from "@/lib/memoria-navegacao";

/** Setinha de voltar: leva para a tela anterior do jeito que a pessoa deixou (filtros, aba, página e rolagem). */
export function BotaoVoltar({ href, rotulo = "Voltar", className }: { href: string; rotulo?: string; className?: string }) {
  const [destino, setDestino] = useState(href);
  useEffect(() => setDestino(enderecoParaVoltar(href)), [href]);
  return (
    <Link
      href={destino}
      scroll={false}
      aria-label={rotulo}
      onClick={() => marcarParaRestaurar(destino)}
      className={["-ml-2 inline-flex size-10 shrink-0 items-center justify-center rounded-full text-texto-suave hover:bg-superficie-2", className].filter(Boolean).join(" ")}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}
