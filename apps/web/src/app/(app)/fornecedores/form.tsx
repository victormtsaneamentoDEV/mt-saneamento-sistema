"use client";

import { useActionState } from "react";
import { Aviso, Botao, Campo, Cartao } from "@/components/ui";
import type { Database } from "@/lib/supabase/tipos-banco";
import { salvarFornecedor } from "./acoes";

type Fornecedor = Partial<Database["public"]["Tables"]["fornecedores"]["Row"]>;

function Texto({ rotulo, name, valor, dica }: { rotulo: string; name: string; valor: string; dica?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{rotulo}</span>
      <textarea name={name} defaultValue={valor} rows={3} placeholder={dica} className="w-full rounded-xl border border-borda bg-superficie px-3 py-2 text-sm" />
    </label>
  );
}

/** Cadastro e edição do fornecedor: contato e o que ele vende. */
export function FormFornecedor({ f = {}, editavel }: { f?: Fornecedor; editavel: boolean }) {
  const [estado, acao, salvando] = useActionState(salvarFornecedor, {});
  const v = (k: keyof Fornecedor) => (f[k] as string | null | undefined) ?? "";
  return (
    <Cartao className="p-4">
      <form action={acao} className="space-y-4">
        {f.id ? <input type="hidden" name="id" value={f.id} /> : null}
        <fieldset className="space-y-3" disabled={!editavel}>
          <Campo rotulo="Nome do fornecedor" name="nome" required defaultValue={v("nome")} autoFocus={!f.id} />
          <Campo rotulo="CNPJ" name="documento" inputMode="numeric" defaultValue={v("documento")} />
          <Texto rotulo="Materiais / itens que trabalham" name="materiais" valor={v("materiais")} dica="Ex.: conexões de ferro fundido, válvulas, tampões, anéis…" />
          <Campo rotulo="Marcas" name="marcas" defaultValue={v("marcas")} />
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Contato (vendedor)" name="contato" defaultValue={v("contato")} />
            <Campo rotulo="E-mail" name="email" type="email" inputMode="email" defaultValue={v("email")} />
            <Campo rotulo="Telefone" name="telefone" inputMode="tel" defaultValue={v("telefone")} />
            <Campo rotulo="Celular (WhatsApp)" name="celular" inputMode="tel" defaultValue={v("celular")} />
          </div>
          <Campo rotulo="Site" name="site" defaultValue={v("site")} />
          <div className="grid grid-cols-[1fr_5rem] gap-3">
            <Campo rotulo="Cidade" name="cidade" defaultValue={v("cidade")} />
            <Campo rotulo="UF" name="uf" maxLength={2} placeholder="SP" defaultValue={v("uf")} />
          </div>
          <Texto rotulo="Condições (prazo, frete, desconto, pedido mínimo)" name="condicoes" valor={v("condicoes")} />
          <Texto rotulo="Observações" name="observacoes" valor={v("observacoes")} />
        </fieldset>
        {editavel ? (
          <Botao type="submit" className="w-full" disabled={salvando}>
            {salvando ? "Salvando…" : f.id ? "Salvar alterações" : "Cadastrar fornecedor"}
          </Botao>
        ) : null}
        {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
        {estado.ok ? <Aviso tipo="ok">{estado.ok}</Aviso> : null}
      </form>
    </Cartao>
  );
}
