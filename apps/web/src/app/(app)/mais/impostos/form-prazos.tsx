"use client";

import { useActionState } from "react";
import { Aviso, Botao } from "@/components/ui";
import { salvarPrazos, type PrazosPedido } from "./acoes";

const CAMPOS: Array<{ chave: keyof PrazosPedido; rotulo: string; ajuda: string }> = [
  { chave: "financeiro", rotulo: "Financeiro conferir", ajuda: "dias úteis desde o pedido" },
  { chave: "separacao", rotulo: "Separação (Estoque)", ajuda: "dias úteis na etapa" },
  { chave: "fabricacao", rotulo: "Fabricação (Fábrica)", ajuda: "dias úteis na etapa" },
  { chave: "paletizacao", rotulo: "Paletização e envio", ajuda: "dias úteis na etapa" },
  { chave: "aviso_entrega", rotulo: "Avisar antes da entrega", ajuda: "dias antes do prazo, se não estiver pronto" },
];

/** Prazos dos pedidos (Victor, 14/12/2026): passou do prazo, o setor (e vendedor, Gerente, Admin) recebe alerta 1 vez. */
export function FormPrazos({ prazos, pode }: { prazos: PrazosPedido; pode: boolean }) {
  const [estado, acao, salvando] = useActionState(salvarPrazos, {});
  const campo = "mt-1 min-h-11 w-full rounded-xl border border-borda-forte bg-superficie px-3 text-right text-sm num";
  return (
    <form action={acao} className="space-y-4">
      <fieldset disabled={!pode} className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {CAMPOS.map((c) => (
          <label key={c.chave} className="block text-sm font-medium">
            {c.rotulo}
            <input name={c.chave} defaultValue={prazos[c.chave]} inputMode="numeric" className={campo} />
            <span className="mt-0.5 block text-xs font-normal text-texto-suave">{c.ajuda}</span>
          </label>
        ))}
      </fieldset>
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      {estado.ok ? <Aviso tipo="ok">{estado.ok}</Aviso> : null}
      {pode ? (
        <Botao type="submit" className="w-full" disabled={salvando}>
          {salvando ? "Salvando…" : "Salvar prazos"}
        </Botao>
      ) : null}
    </form>
  );
}
