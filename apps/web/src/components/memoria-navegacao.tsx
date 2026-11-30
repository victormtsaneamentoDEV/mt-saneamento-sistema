"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { RESTAURAR, apagar, enderecoLimpo, lembrarRolagem, lembrarTela, lerRestaurar, rolagemDe } from "@/lib/memoria-navegacao";

/**
 * Fica no layout: lembra o endereço de cada tela e a rolagem; quando se volta pela setinha, devolve a rolagem
 * (tenta por até 3 s, porque listas como a do estoque chegam depois; para se a pessoa mexer na tela).
 */
export function MemoriaNavegacao() {
  const caminho = usePathname();
  const busca = useSearchParams().toString();

  useEffect(() => {
    const endereco = enderecoLimpo(caminho, busca);
    lembrarTela(caminho, endereco);

    // Grava a rolagem só enquanto a pessoa ainda está nesta tela (ao trocar de tela o Next sobe a nova para o topo).
    let espera: number | undefined;
    const aindaAqui = () => enderecoLimpo(window.location.pathname, window.location.search) === endereco;
    const aoRolar = () => {
      if (espera) window.clearTimeout(espera);
      const y = window.scrollY;
      if (aindaAqui()) lembrarRolagem(endereco, y);
      espera = window.setTimeout(() => {
        if (aindaAqui()) lembrarRolagem(endereco, window.scrollY);
      }, 120);
    };
    window.addEventListener("scroll", aoRolar, { passive: true });

    let cancelado = false;
    let tempo: number | undefined;
    if (lerRestaurar() === endereco) {
      apagar(RESTAURAR);
      const y = rolagemDe(endereco);
      if (!y) window.scrollTo(0, 0);
      else {
        const parar = () => {
          cancelado = true;
        };
        window.addEventListener("wheel", parar, { once: true, passive: true });
        window.addEventListener("touchstart", parar, { once: true, passive: true });
        const inicio = Date.now();
        const tentar = () => {
          if (cancelado) return;
          const cabe = document.documentElement.scrollHeight - window.innerHeight >= y - 4;
          window.scrollTo(0, y);
          if (!cabe && Date.now() - inicio < 3000) tempo = window.setTimeout(tentar, 100);
        };
        tentar();
      }
    }
    return () => {
      if (espera) window.clearTimeout(espera);
      window.removeEventListener("scroll", aoRolar);
      cancelado = true;
      if (tempo) window.clearTimeout(tempo);
    };
  }, [caminho, busca]);

  return null;
}
