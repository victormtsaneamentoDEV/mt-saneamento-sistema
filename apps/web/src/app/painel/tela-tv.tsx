"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Comportamento de TV dos painéis: tema escuro só nesta tela (sem salvar a escolha do aparelho),
 * atualiza os dados sozinho a cada minuto e mostra o relógio (hora de Cuiabá).
 */
export function TelaTV({ segundos = 60 }: { segundos?: number }) {
  const router = useRouter();
  const [agora, setAgora] = useState<Date | null>(null);

  useEffect(() => {
    const raiz = document.documentElement;
    const antes = raiz.dataset.tema;
    raiz.dataset.tema = "escuro";
    return () => {
      if (antes) raiz.dataset.tema = antes;
      else delete raiz.dataset.tema;
    };
  }, []);

  useEffect(() => {
    const atualizar = setInterval(() => router.refresh(), segundos * 1000);
    setAgora(new Date());
    const relogio = setInterval(() => setAgora(new Date()), 15_000);
    return () => {
      clearInterval(atualizar);
      clearInterval(relogio);
    };
  }, [router, segundos]);

  if (!agora) return null;
  return (
    <span className="num block text-4xl leading-none font-bold tabular-nums text-texto" suppressHydrationWarning>
      {new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", hour: "2-digit", minute: "2-digit" }).format(agora)}
    </span>
  );
}
