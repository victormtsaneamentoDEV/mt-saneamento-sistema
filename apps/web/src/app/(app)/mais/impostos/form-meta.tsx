"use client";

import { useActionState } from "react";
import type { ConfigMeta } from "@/lib/meta";
import { Aviso, Botao } from "@/components/ui";
import { salvarMeta } from "./acoes";

/** Meta do mês (Victor, 09/12/2026): aparece no Início de Admin/Gerente e ao lado do lucro de cada orçamento. */
export function FormMeta({ meta, pode }: { meta: ConfigMeta; pode: boolean }) {
  const [estado, acao, salvando] = useActionState(salvarMeta, {});
  const campo = "mt-1 min-h-11 w-full rounded-xl border border-borda-forte bg-superficie px-3 text-right text-sm num";
  return (
    <form action={acao} className="space-y-4">
      <fieldset disabled={!pode} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="block text-sm font-medium">
          Faturamento do mês (R$)
          <input name="faturamento" defaultValue={meta.faturamento.toLocaleString("pt-BR")} inputMode="decimal" className={campo} />
          <span className="mt-0.5 block text-xs font-normal text-texto-suave">conta na aprovação</span>
        </label>
        <label className="block text-sm font-medium">
          Lucro líquido (%)
          <input name="lucro" defaultValue={(meta.lucro * 100).toLocaleString("pt-BR")} inputMode="decimal" className={campo} />
          <span className="mt-0.5 block text-xs font-normal text-texto-suave">depois de impostos, frete, despesas e comissão</span>
        </label>
        <label className="block text-sm font-medium">
          Vale a partir de
          <input name="inicio" type="month" defaultValue={meta.inicio} className={campo} />
        </label>
        <label className="flex items-center gap-2 self-center text-sm font-medium">
          <input name="ativa" type="checkbox" defaultChecked={meta.ativa} className="size-5" />
          Mostrar a meta
        </label>
      </fieldset>
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      {estado.ok ? <Aviso tipo="ok">{estado.ok}</Aviso> : null}
      {pode ? (
        <Botao type="submit" className="w-full" disabled={salvando}>
          {salvando ? "Salvando…" : "Salvar meta"}
        </Botao>
      ) : null}
    </form>
  );
}
