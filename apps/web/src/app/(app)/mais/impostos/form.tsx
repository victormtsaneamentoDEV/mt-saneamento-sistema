"use client";

import { useActionState } from "react";
import type { ConfigResultado } from "@mt-saneamento/regras";
import { Aviso, Botao } from "@/components/ui";
import { salvarImpostos } from "./acoes";

const ROTULOS: Array<[keyof ConfigResultado, string, string?]> = [
  ["pis", "PIS"],
  ["cofins", "COFINS"],
  ["icms", "ICMS (alíquota)"],
  ["reducao_icms", "Redução do ICMS (benefício)", "75 = paga só 25% dos 12%"],
  ["ipi", "IPI (conexões e tubos)"],
  ["ipi_parafuso", "IPI dos parafusos"],
  ["frete_cif", "Frete (só CIF)"],
  ["despesas", "Despesas da empresa"],
  ["icms_interestadual", "ICMS interestadual de MT", "para o DIFAL"],
  ["meta_lucro", "Lucro líquido na nota", "somado no preço dos orçamentos novos; abaixo disso fica amarelo"],
];

const n = (f: number) => (f * 100).toLocaleString("pt-BR", { maximumFractionDigits: 4 });

export function FormImpostos({ cfg, uf, ufs, pode }: { cfg: ConfigResultado; uf: Record<string, number>; ufs: string[]; pode: boolean }) {
  const [estado, acao, salvando] = useActionState(salvarImpostos, {});
  const campo = "mt-1 min-h-11 w-full rounded-xl border border-borda-forte bg-superficie px-3 text-right text-sm num";
  return (
    <form action={acao} className="space-y-5">
      <fieldset disabled={!pode} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {ROTULOS.map(([k, r, dica]) => (
          <label key={k} className="block text-sm font-medium">
            {r} (%)
            <input name={k} defaultValue={n(cfg[k] as number)} inputMode="decimal" className={campo} />
            {dica ? <span className="mt-0.5 block text-xs font-normal text-texto-suave">{dica}</span> : null}
          </label>
        ))}
      </fieldset>
      <fieldset disabled={!pode}>
        <label className="block text-sm font-medium">
          Itens sem IPI (palavras da descrição, uma por linha)
          <textarea name="sem_ipi" defaultValue={cfg.sem_ipi.join("\n")} rows={5} className="mt-1 w-full rounded-xl border border-borda-forte bg-superficie p-3 text-sm" />
          <span className="mt-0.5 block text-xs font-normal text-texto-suave">Parafuso sempre usa o IPI dos parafusos.</span>
        </label>
      </fieldset>
      <fieldset disabled={!pode}>
        <legend className="mb-2 text-sm font-semibold">ICMS interno por estado (%) — para o DIFAL</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {ufs.map((u) => (
            <label key={u} className="block text-xs font-semibold">
              {u}
              <input name={`uf_${u}`} defaultValue={n(uf[u] ?? 0)} inputMode="decimal" className={campo} />
            </label>
          ))}
        </div>
      </fieldset>
      {pode ? (
        <Botao type="submit" className="w-full" disabled={salvando}>
          {salvando ? "Salvando…" : "Salvar"}
        </Botao>
      ) : null}
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      {estado.ok ? <Aviso tipo="ok">{estado.ok}</Aviso> : null}
    </form>
  );
}
