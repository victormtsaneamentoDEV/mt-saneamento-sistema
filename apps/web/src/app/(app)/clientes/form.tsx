"use client";

import { useActionState } from "react";
import { ConsultarReceita } from "@/components/consultar-receita";
import { Aviso, Botao, Campo, Cartao } from "@/components/ui";
import { salvarCliente } from "./acoes";

export interface DadosCliente {
  id?: number;
  razao_social?: string | null;
  fantasia?: string | null;
  documento?: string | null;
  ie?: string | null;
  contribuinte_icms?: boolean | null;
  contato?: string | null;
  telefone?: string | null;
  celular?: string | null;
  email?: string | null;
  endereco?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  uf?: string | null;
  cep?: string | null;
}

/** Cadastro e edição do cliente. CNPJ com o atalho "Consultar CNPJ na Receita" (o mesmo do orçamento). */
export function FormCliente({ c = {}, editavel }: { c?: DadosCliente; editavel: boolean }) {
  const [estado, acao, salvando] = useActionState(salvarCliente, {});
  const v = (k: keyof DadosCliente) => (c[k] as string | null | undefined) ?? "";
  return (
    <Cartao className="p-4">
      <form action={acao} className="space-y-4">
        {c.id ? <input type="hidden" name="id" value={c.id} /> : null}
        <fieldset className="space-y-3" disabled={!editavel}>
          <div>
            <Campo rotulo="CNPJ ou CPF" name="documento" inputMode="numeric" defaultValue={v("documento")} autoFocus={!c.id} />
            {editavel ? <ConsultarReceita campo="documento" /> : null}
          </div>
          <Campo rotulo="Razão social" name="razao_social" required defaultValue={v("razao_social")} />
          <Campo rotulo="Nome fantasia" name="fantasia" defaultValue={v("fantasia")} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Campo rotulo="Inscrição estadual" name="ie" defaultValue={v("ie")} />
              {editavel ? (
                <div className="mt-1 text-xs">
                  <a className="font-medium text-marca" href="http://www.sintegra.gov.br/" target="_blank" rel="noopener">
                    Consultar Sintegra ↗
                  </a>
                </div>
              ) : null}
            </div>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Contribuinte de ICMS?</span>
              <select
                name="contribuinte_icms"
                defaultValue={c.contribuinte_icms === true ? "sim" : c.contribuinte_icms === false ? "nao" : ""}
                className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-2"
              >
                <option value="">Automático pela IE</option>
                <option value="sim">Sim (tem IE)</option>
                <option value="nao">Não (sem IE, CPF ou órgão público)</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Contato" name="contato" defaultValue={v("contato")} />
            <Campo rotulo="E-mail" name="email" type="email" inputMode="email" defaultValue={v("email")} />
            <Campo rotulo="Telefone" name="telefone" inputMode="tel" defaultValue={v("telefone")} />
            <Campo rotulo="Celular (WhatsApp)" name="celular" inputMode="tel" defaultValue={v("celular")} />
          </div>
          <Campo rotulo="Endereço" name="endereco" defaultValue={v("endereco")} />
          <div className="grid grid-cols-[1fr_1fr] gap-3">
            <Campo rotulo="Bairro" name="bairro" defaultValue={v("bairro")} />
            <Campo rotulo="CEP" name="cep" inputMode="numeric" defaultValue={v("cep")} />
          </div>
          <div className="grid grid-cols-[1fr_5rem] gap-3">
            <Campo rotulo="Cidade" name="cidade" defaultValue={v("cidade")} />
            <Campo rotulo="UF" name="uf" maxLength={2} placeholder="MT" defaultValue={v("uf")} />
          </div>
        </fieldset>
        {editavel ? (
          <Botao type="submit" className="w-full" disabled={salvando}>
            {salvando ? "Salvando…" : c.id ? "Salvar alterações" : "Cadastrar cliente"}
          </Botao>
        ) : null}
        {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
        {estado.ok ? <Aviso tipo="ok">{estado.ok}</Aviso> : null}
      </form>
    </Cartao>
  );
}
