"use client";

import { useActionState } from "react";
import { Aviso, Botao, Campo } from "@/components/ui";
import { criarInventario } from "./acoes";

export function FormNovoInventario({ categorias }: { categorias: Array<{ id: number; nome: string }> }) {
  const [estado, acao, enviando] = useActionState(criarInventario, {});
  return (
    <form action={acao} className="space-y-3">
      <Campo rotulo="Nome" name="titulo" placeholder="ex.: Válvulas do galpão 1" required />
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Categoria (opcional)</span>
        <select name="categoria_id" className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-3 text-sm">
          <option value="">Produtos avulsos (escolho na hora)</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
      </label>
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      <Botao type="submit" className="w-full" disabled={enviando}>
        {enviando ? "Criando…" : "Começar inventário"}
      </Botao>
    </form>
  );
}
