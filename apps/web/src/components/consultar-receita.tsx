"use client";

import { useState } from "react";

/** Site da Receita para emitir o Comprovante de Inscrição (razão social) — pedido do Victor em 11/11/2026. */
export const URL_RECEITA_CNPJ = "https://solucoes.receita.fazenda.gov.br/Servicos/cnpjreva/";

/**
 * Link "Consultar CNPJ na Receita": copia o CNPJ digitado no campo `campo` do mesmo formulário e abre o site da
 * Receita em outra aba (o site tem captcha, não dá para preencher sozinho — é só colar).
 */
export function ConsultarReceita({ campo }: { campo: string }) {
  const [aviso, setAviso] = useState("");
  return (
    // Mesmo visual do "Consultar Sintegra ↗" da inscrição estadual.
    <div className="mt-1 flex flex-wrap gap-x-3 text-xs">
      <a
        className="font-medium text-marca"
        href={URL_RECEITA_CNPJ}
        target="_blank"
        rel="noopener"
        onClick={(e) => {
          const input = e.currentTarget.closest("form")?.querySelector<HTMLInputElement>(`input[name="${campo}"]`);
          const digitos = (input?.value ?? "").replace(/\D/g, "");
          if (digitos.length === 14) {
            navigator.clipboard?.writeText(digitos).then(
              () => setAviso("CNPJ copiado. É só colar no site da Receita."),
              () => setAviso(""),
            );
          } else {
            setAviso(digitos.length === 11 ? "A Receita só consulta CNPJ (não CPF)." : "");
          }
        }}
      >
        Consultar CNPJ na Receita ↗
      </a>
      {aviso ? <span className="text-texto-suave">{aviso}</span> : null}
    </div>
  );
}
