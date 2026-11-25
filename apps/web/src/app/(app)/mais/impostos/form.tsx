"use client";

import { useActionState } from "react";
import type { ConfigResultado } from "@mt-saneamento/regras";
import { Aviso, Botao } from "@/components/ui";
import { salvarImpostos } from "./acoes";

const ROTULOS: Array<[keyof ConfigResultado, string, string?]> = [
  ["pis", "PIS"],
  ["cofins", "COFINS"],
  ["icms", "ICMS dos itens com IPI"],
  ["reducao_icms", "Redução do ICMS com IPI", "75 = paga só 25% dos 13%"],
  ["icms_sem_ipi", "ICMS dos itens sem IPI", "válvulas, tampas, anéis…"],
  ["reducao_icms_sem_ipi", "Redução do ICMS sem IPI", "83 = paga só 17% dos 17%"],
  ["ipi", "IPI (conexões e tubos)"],
  ["ipi_parafuso", "IPI dos parafusos"],
  ["frete_cif", "Frete (só CIF)", "padrão; dá para mudar em cada orçamento"],
  ["despesas", "Despesas da empresa", "padrão; dá para mudar em cada orçamento"],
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
      {/* DIFAL fora do preço desde 16/11/2026: ICMS por estado e interestadual ficam guardados, sem aparecer na tela. */}
      <input type="hidden" name="icms_interestadual" value={n(cfg.icms_interestadual)} />
      {ufs.map((u) => (
        <input key={u} type="hidden" name={`uf_${u}`} value={n(uf[u] ?? 0)} />
      ))}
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
