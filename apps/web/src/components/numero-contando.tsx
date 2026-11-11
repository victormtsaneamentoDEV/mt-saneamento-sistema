"use client";

import { useLayoutEffect, useState } from "react";

/**
 * Número que "conta" de zero até o valor ao abrir a tela (Início). Recebe o texto já formatado
 * ("R$ 2.624.657,35", "1.234", "45%") e anima só a parte numérica, no mesmo formato.
 * Não anima com "reduzir movimento" nem em testes automáticos (navigator.webdriver).
 */
export function NumeroContando({ texto, duracao = 900 }: { texto: string; duracao?: number }) {
  const [mostrado, setMostrado] = useState(texto);

  useLayoutEffect(() => {
    const m = /^(\D*?)(-?[\d.]+(?:,\d+)?)(.*)$/.exec(texto);
    if (!m) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.webdriver) return;
    const [, antes, num, depois] = m;
    const decimais = num!.includes(",") ? num!.split(",")[1]!.length : 0;
    const alvo = Number(num!.replace(/\./g, "").replace(",", "."));
    if (!Number.isFinite(alvo) || alvo === 0) return;
    const fmt = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: decimais, maximumFractionDigits: decimais });
    let quadro = 0;
    const inicio = performance.now();
    const passo = (agora: number) => {
      const t = Math.min(1, (agora - inicio) / duracao);
      const suave = 1 - Math.pow(1 - t, 3);
      setMostrado(t >= 1 ? texto : `${antes}${fmt.format(alvo * suave)}${depois}`);
      if (t < 1) quadro = requestAnimationFrame(passo);
    };
    setMostrado(`${antes}${fmt.format(0)}${depois}`);
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [texto, duracao]);

  return <>{mostrado}</>;
}
