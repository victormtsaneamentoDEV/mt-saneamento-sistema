"use client";

import { useActionState } from "react";
import { Aviso, Botao } from "@/components/ui";
import { ESFORCOS_IA, MODELOS_IA, type EsforcoIa, type ModeloIa } from "@/lib/ia/opcoes";
import { salvarConfigIa } from "./acoes";

export function FormIa({ modelo, esforco }: { modelo: ModeloIa; esforco: EsforcoIa }) {
  const [estado, acao, salvando] = useActionState(salvarConfigIa, {});
  const classe = "mt-1 min-h-11 w-full rounded-xl border border-borda-forte bg-superficie px-3 text-sm";
  return (
    <form action={acao} className="space-y-3">
      <label className="block text-sm font-medium">
        Modelo
        <select name="modelo" defaultValue={modelo} className={classe}>
          {Object.entries(MODELOS_IA).map(([id, m]) => (
            <option key={id} value={id}>
              {m.nome}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium">
        Esforço de raciocínio
        <select name="esforco" defaultValue={esforco} className={classe}>
          {Object.entries(ESFORCOS_IA).map(([id, nome]) => (
            <option key={id} value={id}>
              {nome}
            </option>
          ))}
        </select>
      </label>
      <Botao type="submit" className="w-full" disabled={salvando}>
        {salvando ? "Salvando…" : "Salvar"}
      </Botao>
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      {estado.ok ? <Aviso tipo="ok">✅ {estado.ok}</Aviso> : null}
    </form>
  );
}
