"use client";

import { useActionState, useState } from "react";
import type { ConfigResultado } from "@mt-saneamento/regras";
import { Aviso, Botao } from "@/components/ui";
import { salvarImpostos } from "./acoes";

const ROTULOS: Array<[keyof ConfigResultado, string, string?]> = [
  ["pis", "PIS"],
  ["cofins", "COFINS"],
  ["icms", "ICMS em MT: itens com IPI"],
  ["reducao_icms", "Redução em MT: com IPI", "85 = paga só 15% dos 17%"],
  ["icms_sem_ipi", "ICMS em MT: itens sem IPI", "válvulas, tampas, anéis…"],
  ["reducao_icms_sem_ipi", "Redução em MT: sem IPI", "85 = paga só 15% dos 17%"],
  ["icms_interestadual", "ICMS para fora de MT", "interestadual; base do DIFAL"],
  ["reducao_icms_interestadual", "Redução para fora de MT", "70 = paga só 30% dos 12%"],
  ["ipi", "IPI (conexões e tubos)"],
  ["ipi_parafuso", "IPI dos parafusos"],
  ["irpj_csll", "IRPJ + CSLL (lucro presumido)", "≈ 3,08% da receita sem IPI (DARF 3º tri/2026)"],
  ["frete_cif", "Frete (só CIF)", "padrão; dá para mudar em cada orçamento"],
  ["despesas", "Despesas da empresa", "padrão; dá para mudar em cada orçamento"],
  ["meta_lucro", "Lucro líquido na nota", "somado no preço dos orçamentos novos; abaixo disso fica amarelo"],
];

const n = (f: number) => (f * 100).toLocaleString("pt-BR", { maximumFractionDigits: 4 });

export function FormImpostos({ cfg, uf, fcp, ufs, pode }: { cfg: ConfigResultado; uf: Record<string, number>; fcp: Record<string, number>; ufs: string[]; pode: boolean }) {
  const [estado, acao, salvando] = useActionState(salvarImpostos, {});
  const campo = "mt-1 min-h-11 w-full rounded-xl border border-borda-forte bg-superficie px-3 text-right text-sm num";
  return (
    <form action={acao} className="space-y-5">
      <fieldset disabled={!pode} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {ROTULOS.map(([k, r, dica]) => (
          <CampoLiga key={k} k={k} rotulo={r} dica={dica} cfg={cfg} campo={campo} />
        ))}
      </fieldset>
      <fieldset disabled={!pode}>
        <label className="block text-sm font-medium">
          Itens sem IPI (palavras da descrição, uma por linha)
          <textarea name="sem_ipi" defaultValue={cfg.sem_ipi.join("\n")} rows={5} className="mt-1 w-full rounded-xl border border-borda-forte bg-superficie p-3 text-sm" />
          <span className="mt-0.5 block text-xs font-normal text-texto-suave">Parafuso sempre usa o IPI dos parafusos.</span>
        </label>
      </fieldset>
      {/* DIFAL de volta ao preço (25/11/2026): ICMS interno de cada estado, para cliente não contribuinte fora de MT. */}
      <fieldset disabled={!pode}>
        <legend className="mb-1 text-sm font-medium">ICMS interno de cada estado (%) — DIFAL = estado − 12% (+2% com fundo de pobreza)</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {ufs.map((u) => (
            <label key={u} className="block text-xs font-medium">
              {u}
              <input name={`uf_${u}`} defaultValue={n(uf[u] ?? 0)} inputMode="decimal" className={campo} />
              <span className="mt-0.5 flex items-center gap-1 font-normal text-texto-suave">
                <input type="checkbox" name={`fcp_${u}`} defaultChecked={(fcp[u] ?? 0) > 0} className="size-3.5 accent-marca" />
                F. pobreza +2%
              </span>
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Usado no DIFAL de cliente não contribuinte com entrega fora de MT: estado − 12%, e +2% se o estado tiver fundo de
          pobreza marcado (ex.: SP 18% − 12% = 6%). Valores da tabela de alíquotas (Victor, 10/12/2026);
          quando um estado mudar a alíquota, troque aqui e salve — vale daqui em diante (orçamentos já feitos não são recalculados em massa).
        </p>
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

/** Percentual com chave liga/desliga ao lado (desligado = 0 na conta; o número fica guardado para religar). */
function CampoLiga({ k, rotulo, dica, cfg, campo }: { k: keyof ConfigResultado; rotulo: string; dica?: string; cfg: ConfigResultado; campo: string }) {
  const guardado = cfg.guardados?.[k];
  const [ligado, setLigado] = useState(guardado === undefined);
  const valor = guardado ?? (cfg[k] as number);
  return (
    <div className="block text-sm font-medium">
      <div className="flex items-center justify-between gap-2">
        <span>{rotulo} (%)</span>
        <label className="flex items-center gap-1 text-xs font-normal text-texto-suave" title={ligado ? "Desligar (fica 0 na conta)" : "Ligar"}>
          <input type="checkbox" name={`liga_${k}`} checked={ligado} onChange={(e) => setLigado(e.target.checked)} className="size-4 accent-marca" />
          {ligado ? "ligado" : "desligado"}
        </label>
      </div>
      <input name={k} defaultValue={n(valor)} inputMode="decimal" className={`${campo} ${ligado ? "" : "opacity-50 line-through"}`} />
      {dica ? <span className="mt-0.5 block text-xs font-normal text-texto-suave">{dica}</span> : null}
    </div>
  );
}
