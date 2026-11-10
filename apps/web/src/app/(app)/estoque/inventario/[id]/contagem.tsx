"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { Botao, Cartao } from "@/components/ui";
import { qtd } from "@/lib/formato";
import { salvarContagem } from "../acoes";

export interface ProdutoContagem {
  id: string;
  codigo: string;
  descricao: string;
  unidade: string;
  porMarca: Record<string, number>;
  contado: Record<number, number>;
}

/** Um produto: um campo por marca. Vazio = não contado; 0 = contei e não tem. */
export function ContagemProduto({
  inventarioId,
  produto,
  marcas,
  editavel,
}: {
  inventarioId: number;
  produto: ProdutoContagem;
  marcas: Array<{ id: number; nome: string }>;
  editavel: boolean;
}) {
  const inicial = Object.fromEntries(marcas.map((m) => [m.id, produto.contado[m.id] !== undefined ? String(produto.contado[m.id]).replace(".", ",") : ""]));
  const [valores, setValores] = useState<Record<number, string>>(inicial);
  const [estado, setEstado] = useState<{ erro?: string; ok?: string }>({});
  const [salvando, iniciar] = useTransition();
  const mudou = JSON.stringify(valores) !== JSON.stringify(inicial);
  // Mostra primeiro as marcas que têm saldo ou já foram contadas.
  const visiveis = marcas.filter((m) => (produto.porMarca[m.nome] ?? 0) !== 0 || inicial[m.id] !== "");
  const [todas, setTodas] = useState(visiveis.length === 0);
  const lista = todas ? marcas : visiveis;

  function salvar() {
    iniciar(async () => {
      const r = await salvarContagem({
        inventarioId,
        produtoId: produto.id,
        unidade: produto.unidade,
        contagens: marcas.map((m) => ({ marcaId: m.id, quantidade: valores[m.id] ?? "" })),
      });
      setEstado(r);
    });
  }

  return (
    <Cartao className="p-3">
      <p className="text-sm font-semibold leading-snug">{produto.descricao}</p>
      <p className="mb-2 text-xs text-texto-suave">
        {produto.codigo} · {produto.unidade}
      </p>
      <div className="space-y-2">
        {lista.map((m) => (
          <label key={m.id} className="grid grid-cols-[1fr_auto_6.5rem] items-center gap-2 text-sm">
            <span>{m.nome}</span>
            <span className="num text-xs text-texto-suave">sistema {qtd(produto.porMarca[m.nome] ?? 0)}</span>
            <input
              value={valores[m.id] ?? ""}
              disabled={!editavel}
              onChange={(e) => {
                setEstado({});
                setValores((v) => ({ ...v, [m.id]: e.target.value }));
              }}
              inputMode={produto.unidade === "UN" ? "numeric" : "decimal"}
              placeholder="contado"
              aria-label={`Contado ${m.nome}`}
              className="num min-h-11 rounded-xl border border-borda bg-superficie px-3 text-right disabled:opacity-60"
            />
          </label>
        ))}
      </div>
      {editavel ? (
        <div className="mt-3 flex items-center gap-2">
          {!todas ? (
            <button type="button" onClick={() => setTodas(true)} className="text-xs font-medium text-marca">
              + outras marcas
            </button>
          ) : null}
          <span className="flex-1 text-right text-xs">
            {estado.erro ? <span className="text-perigo">{estado.erro}</span> : null}
            {estado.ok && !mudou ? (
              <span className="inline-flex items-center gap-1 text-ok">
                <Check className="size-3" /> {estado.ok}
              </span>
            ) : null}
          </span>
          <Botao type="button" variante="secundario" onClick={salvar} disabled={salvando || !mudou} className="min-h-10">
            {salvando ? "Salvando…" : "Salvar"}
          </Botao>
        </div>
      ) : null}
    </Cartao>
  );
}
