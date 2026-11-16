"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { SeletorProduto } from "@/components/seletor-produto";
import { Aviso, Botao, Campo, Cartao } from "@/components/ui";
import { qtd } from "@/lib/formato";
import { erroQuantidade, lerQuantidade } from "@/lib/quantidade";
import type { ProdutoBusca } from "../../acoes";
import { criarCompra } from "../acoes";

interface Linha {
  produto: ProdutoBusca;
  marcaId: number;
  quantidade: string;
  custo: string;
}

export function FormCompra({
  marcas,
  fornecedores,
  veCusto,
}: {
  marcas: Array<{ id: number; nome: string }>;
  fornecedores: string[];
  veCusto: boolean;
}) {
  const router = useRouter();
  const [fornecedor, setFornecedor] = useState("");
  const [pedido, setPedido] = useState("");
  const [previsao, setPrevisao] = useState("");
  const [obs, setObs] = useState("");
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, iniciar] = useTransition();

  // Marca da entrada: a do fornecedor quando ele é uma marca (PAM, ANGOLINI…), senão SEM MARCA.
  const marcaDoFornecedor = () =>
    marcas.find((m) => m.nome === fornecedor.trim().toUpperCase())?.id ?? marcas.find((m) => m.nome === "SEM MARCA")?.id ?? marcas[0]!.id;
  const erros = linhas.map((l) => erroQuantidade(l.quantidade, l.produto.unidade));
  const lerCusto = (t: string) => (t.trim() ? lerQuantidade(t.replace(/R\$\s*/i, "")) : null);

  function adicionar(p: ProdutoBusca) {
    setErro(null);
    setLinhas((ls) => [...ls, { produto: p, marcaId: marcaDoFornecedor(), quantidade: "", custo: "" }]);
  }
  const mudar = (i: number, x: Partial<Linha>) => setLinhas((ls) => ls.map((l, j) => (j === i ? { ...l, ...x } : l)));

  function salvar() {
    if (erros.some(Boolean)) return setErro("Confira as quantidades marcadas em vermelho.");
    if (linhas.some((l) => l.custo.trim() && lerCusto(l.custo) === null)) return setErro("Custo inválido em algum item (ex.: 350,90).");
    iniciar(async () => {
      const r = await criarCompra({
        fornecedor,
        pedidoFornecedor: pedido,
        previsao,
        observacoes: obs,
        itens: linhas.map((l) => ({ produtoId: l.produto.id, marcaId: l.marcaId, quantidade: lerQuantidade(l.quantidade)!, custo: lerCusto(l.custo) })),
      });
      if (r.erro) setErro(r.erro);
      else router.push(`/estoque/compras/${r.id}`);
    });
  }

  return (
    <div className="space-y-4">
      <Campo rotulo="Fornecedor" name="fornecedor" value={fornecedor} onChange={(e) => setFornecedor(e.target.value)} list="fornecedores" placeholder="ex.: PAM, ANGOLINI, CBI" />
      <datalist id="fornecedores">
        {fornecedores.map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Nº do pedido no fornecedor" name="pedido" value={pedido} onChange={(e) => setPedido(e.target.value)} placeholder="opcional" />
        <Campo rotulo="Previsão de chegada" name="previsao" type="date" value={previsao} onChange={(e) => setPrevisao(e.target.value)} />
      </div>
      <Campo rotulo="Observações" name="obs" value={obs} onChange={(e) => setObs(e.target.value)} placeholder="opcional" />

      <div>
        <p className="mb-1.5 text-sm font-medium">Itens ({linhas.length})</p>
        <SeletorProduto aoEscolher={adicionar} placeholder="Adicionar produto (código, descrição, DN)" />
      </div>

      {linhas.length ? (
        <Cartao className="divide-y divide-borda">
          {linhas.map((l, i) => (
            <div key={`${l.produto.id}-${i}`} className="space-y-2 p-3">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{l.produto.descricao}</p>
                  <p className="text-xs text-texto-suave">
                    {l.produto.codigo} · tem {qtd(l.produto.saldo)} {l.produto.unidade}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Remover item"
                  onClick={() => setLinhas((ls) => ls.filter((_, j) => j !== i))}
                  className="rounded-lg p-2 text-texto-suave hover:bg-superficie-2"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
              <div className={veCusto ? "grid grid-cols-[1fr_6rem_7rem] gap-2" : "grid grid-cols-[1fr_7rem] gap-2"}>
                <select
                  aria-label="Marca da entrada"
                  value={l.marcaId}
                  onChange={(e) => mudar(i, { marcaId: Number(e.target.value) })}
                  className="min-h-11 rounded-xl border border-borda bg-superficie px-2 text-sm"
                >
                  {marcas.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nome}
                    </option>
                  ))}
                </select>
                <input
                  aria-label="Quantidade"
                  value={l.quantidade}
                  inputMode={l.produto.unidade === "UN" ? "numeric" : "decimal"}
                  placeholder={`Qtd (${l.produto.unidade})`}
                  onChange={(e) => mudar(i, { quantidade: e.target.value })}
                  className={`num min-h-11 rounded-xl border bg-superficie px-3 text-right ${l.quantidade && erros[i] ? "border-perigo" : "border-borda"}`}
                />
                {veCusto ? (
                  <input
                    aria-label="Custo unitário (opcional)"
                    value={l.custo}
                    inputMode="decimal"
                    placeholder="R$ un. (opc.)"
                    onChange={(e) => mudar(i, { custo: e.target.value })}
                    className="num min-h-11 rounded-xl border border-borda bg-superficie px-3 text-right"
                  />
                ) : null}
              </div>
              {l.quantidade && erros[i] ? <p className="text-xs text-perigo">{erros[i]}</p> : null}
            </div>
          ))}
        </Cartao>
      ) : null}

      {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
      <Botao
        type="button"
        onClick={salvar}
        className="w-full text-base"
        disabled={enviando || !fornecedor.trim() || !linhas.length || linhas.some((l) => !l.quantidade)}
      >
        {enviando ? "Salvando…" : `Registrar compra (${linhas.length} ${linhas.length === 1 ? "item" : "itens"})`}
      </Botao>
      <p className="text-center text-xs text-texto-suave">Nada entra no estoque agora. A entrada é lançada quando a mercadoria chegar.</p>
    </div>
  );
}
