"use client";

import { useActionState } from "react";
import { Aviso, Botao, Campo } from "@/components/ui";
import { salvarMeusDados } from "./acoes";

export function FormMeusDados(p: { nome: string; celular: string; email: string }) {
  const [estado, acao, salvando] = useActionState(salvarMeusDados, {});
  return (
    <form action={acao} className="space-y-4">
      <Campo rotulo="Nome na proposta" name="nome" defaultValue={p.nome} />
      <Campo rotulo="Celular / WhatsApp" name="celular" defaultValue={p.celular} inputMode="tel" placeholder="(65) 99999-0000" />
      <Campo rotulo="E-mail comercial" name="email" defaultValue={p.email} inputMode="email" placeholder="vendas@mtsaneamento.com.br" />
      <input type="hidden" name="modelo" value="MT_COMPLETO" />
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      {estado.ok ? <Aviso tipo="ok">✅ {estado.ok}</Aviso> : null}
      <Botao type="submit" className="w-full" disabled={salvando}>
        {salvando ? "Salvando…" : "Salvar"}
      </Botao>
    </form>
  );
}
