"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Barra fina no topo que aparece no instante do clique num link interno e some quando a nova tela chega.
 * Dá retorno imediato (a pessoa sabe que o sistema "ouviu") sem trocar a tela por um esqueleto.
 */
export function BarraProgresso() {
  const caminho = usePathname();
  const params = useSearchParams();
  const [ativa, setAtiva] = useState(false);

  // Chegou a nova tela: some.
  useEffect(() => setAtiva(false), [caminho, params]);

  useEffect(() => {
    function clique(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      const url = new URL(href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname.includes("/pdf") || url.pathname.startsWith("/mais/relatorios/") || url.pathname.startsWith("/mais/backup/")) return; // arquivos
      if (url.pathname === location.pathname && url.search === location.search) return;
      setAtiva(true);
    }
    document.addEventListener("click", clique, true);
    return () => document.removeEventListener("click", clique, true);
  }, []);

  // Segurança: nunca fica presa.
  useEffect(() => {
    if (!ativa) return;
    const t = setTimeout(() => setAtiva(false), 15000);
    return () => clearTimeout(t);
  }, [ativa]);

  if (!ativa) return null;
  return (
    <div role="progressbar" aria-label="Carregando" className="fixed inset-x-0 top-0 z-[60] h-[3px] overflow-hidden bg-marca/15">
      <div className="barra-progresso h-full w-1/3 bg-marca" />
    </div>
  );
}
