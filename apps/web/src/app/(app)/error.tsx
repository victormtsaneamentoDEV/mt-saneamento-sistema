"use client";

import { Botao } from "@/components/ui";

export default function Erro({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="rounded-[10px] border border-borda bg-superficie p-6 text-center">
      <h1 className="mb-2 text-lg font-bold">Algo deu errado</h1>
      <p className="mb-4 text-sm text-texto-suave">{error.message || "Tente de novo em instantes."}</p>
      <Botao onClick={reset}>Tentar de novo</Botao>
    </div>
  );
}
