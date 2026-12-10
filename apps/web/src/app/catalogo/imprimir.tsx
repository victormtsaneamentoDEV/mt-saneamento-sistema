"use client";

import { Printer } from "lucide-react";

/** "Salvar em PDF": abre a impressão do navegador (escolher "Salvar como PDF"). */
export function BotaoImprimir() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/40 px-4 text-sm font-semibold text-white hover:bg-white/10 print:hidden"
    >
      <Printer className="size-4" aria-hidden /> Salvar em PDF
    </button>
  );
}
