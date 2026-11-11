"use client";

import { Moon, Sun } from "lucide-react";
import { cx } from "@/components/ui";

/**
 * Botão minimalista de tema (claro/escuro). A escolha fica salva no aparelho (localStorage "tema");
 * sem escolha, o sistema segue o modo do celular/computador. O ícone certo aparece só por CSS (globals.css),
 * então não há diferença entre o que o servidor manda e o que a tela mostra.
 */
export function BotaoTema({ className }: { className?: string }) {
  function alternar() {
    const raiz = document.documentElement;
    const escuroAgora =
      raiz.dataset.tema === "escuro" || (raiz.dataset.tema !== "claro" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    const novo = escuroAgora ? "claro" : "escuro";
    raiz.dataset.tema = novo;
    try {
      localStorage.setItem("tema", novo);
    } catch {
      // aparelho sem armazenamento: vale só nesta tela
    }
  }
  return (
    <button
      type="button"
      onClick={alternar}
      aria-label="Alternar tema claro/escuro"
      title="Tema claro / escuro"
      className={cx("inline-flex size-11 items-center justify-center rounded-full text-texto-suave hover:bg-superficie-2 hover:text-texto", className)}
    >
      <Moon className="icone-lua size-5" aria-hidden />
      <Sun className="icone-sol size-5" aria-hidden />
    </button>
  );
}
