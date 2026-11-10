"use client";

import { useActionState } from "react";
import { Aviso, Botao, Campo } from "@/components/ui";
import { salvarMeusDados } from "./acoes";

export function FormMeusDados(p: { nome: string; celular: string; email: string; modelo: string }) {
  const [estado, acao, salvando] = useActionState(salvarMeusDados, {});
  return (
    <form action={acao} className="space-y-4">
      <Campo rotulo="Nome na proposta" name="nome" defaultValue={p.nome} />
      <Campo rotulo="Celular / WhatsApp" name="celular" defaultValue={p.celular} inputMode="tel" placeholder="(65) 99999-0000" />
      <Campo rotulo="E-mail comercial" name="email" defaultValue={p.email} inputMode="email" placeholder="vendas@mtsaneamento.com.br" />
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Modelo do PDF</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { v: "MT_COMPLETO", t: "MT completo", d: "Modelo da Brasil Infra: dados completos do cliente, valor sem IPI, IPI e com IPI." },
            { v: "MT_SIMPLES", t: "MT simples", d: "Modelo da aba PROPOSTA (Marco): cabeçalho enxuto, preço unit., IPI, + IPI e subtotal." },
          ].map((m) => (
            <label key={m.v} className="flex cursor-pointer gap-3 rounded-xl border border-borda bg-superficie p-3 has-[:checked]:border-marca has-[:checked]:ring-2 has-[:checked]:ring-marca/20">
              <input type="radio" name="modelo" value={m.v} defaultChecked={p.modelo === m.v} className="mt-1 size-4 accent-[var(--marca)]" />
              <span>
                <span className="block text-sm font-semibold">{m.t}</span>
                <span className="block text-xs text-texto-suave">{m.d}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      {estado.ok ? <Aviso tipo="ok">✅ {estado.ok}</Aviso> : null}
      <Botao type="submit" className="w-full" disabled={salvando}>
        {salvando ? "Salvando…" : "Salvar"}
      </Botao>
    </form>
  );
}
