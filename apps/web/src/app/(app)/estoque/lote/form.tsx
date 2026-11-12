"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Escolha } from "@/components/escolha";
import { SeletorProduto } from "@/components/seletor-produto";
import { Aviso, Botao, Campo, Cartao } from "@/components/ui";
import { qtd } from "@/lib/formato";
import { erroQuantidade, lerQuantidade, marcaSugerida } from "@/lib/quantidade";
import { lancarLote, type EstadoLote, type ProdutoBusca } from "../acoes";

interface Linha {
  produto: ProdutoBusca;
  marcaId: number;
  quantidade: string;
}

export function FormLote({ marcas }: { marcas: Array<{ id: number; nome: string }> }) {
  const [tipo, setTipo] = useState<"ENTRADA" | "SAIDA">("SAIDA");
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [documento, setDocumento] = useState("");
  const [motivo, setMotivo] = useState("");
  const [estado, setEstado] = useState<EstadoLote>({});
  const [enviando, iniciar] = useTransition();

  const nomeMarca = (id: number) => marcas.find((m) => m.id === id)?.nome ?? "";
  const erros = linhas.map((l) => erroQuantidade(l.quantidade, l.produto.unidade));
  const negativos = linhas.filter(
    (l) => tipo === "SAIDA" && (l.produto.porMarca[nomeMarca(l.marcaId)] ?? 0) - (lerQuantidade(l.quantidade) ?? 0) < 0,
  );

  function adicionar(p: ProdutoBusca) {
    setEstado({});
    setLinhas((ls) => [...ls, { produto: p, marcaId: marcaSugerida(tipo, marcas, p.porMarca) ?? marcas[0]!.id, quantidade: "" }]);
  }

  function enviar() {
    if (erros.some(Boolean)) return setEstado({ erro: "Confira as quantidades marcadas em vermelho." });
    iniciar(async () => {
      const r = await lancarLote({
        tipo,
        documento,
        motivo,
        itens: linhas.map((l) => ({ produtoId: l.produto.id, marcaId: l.marcaId, quantidade: lerQuantidade(l.quantidade)! })),
      });
      setEstado(r);
      if (r.ok) {
        setLinhas([]);
        setDocumento("");
        setMotivo("");
      }
    });
  }

  return (
    <div className="space-y-5">
      <Escolha
        rotulo="Tipo do lote"
        opcoes={[
          { valor: "SAIDA" as const, rotulo: "Saída (baixa)", detalhe: "Nota faturada / despachado" },
          { valor: "ENTRADA" as const, rotulo: "Entrada", detalhe: "Nota de compra recebida" },
        ]}
        valor={tipo}
        aoMudar={setTipo}
        colunas={2}
      />
      <Campo rotulo="Nota fiscal / documento (obrigatório)" name="documento" value={documento} onChange={(e) => setDocumento(e.target.value)} />
      <Campo rotulo="Motivo (opcional)" name="motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder={tipo === "SAIDA" ? "ex.: Venda" : "ex.: Compra"} />

      <div>
        <p className="mb-1.5 text-sm font-medium">Itens ({linhas.length})</p>
        <SeletorProduto aoEscolher={adicionar} placeholder="Adicionar produto ao lote" />
      </div>

      {linhas.length ? (
        <Cartao className="divide-y divide-borda">
          {linhas.map((l, i) => {
            const saldoMarca = l.produto.porMarca[nomeMarca(l.marcaId)] ?? 0;
            return (
              <div key={`${l.produto.id}-${i}`} className="space-y-2 p-3">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{l.produto.descricao}</p>
                    <p className="text-xs text-texto-suave">{l.produto.codigo}</p>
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
                <div className="grid grid-cols-[1fr_7rem] gap-2">
                  <select
                    aria-label="Marca"
                    value={l.marcaId}
                    onChange={(e) => setLinhas((ls) => ls.map((x, j) => (j === i ? { ...x, marcaId: Number(e.target.value) } : x)))}
                    className="min-h-11 rounded-xl border border-borda bg-superficie px-2 text-sm"
                  >
                    {marcas.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nome} ({qtd(l.produto.porMarca[m.nome] ?? 0)})
                      </option>
                    ))}
                  </select>
                  <input
                    aria-label="Quantidade"
                    value={l.quantidade}
                    inputMode={l.produto.unidade === "UN" ? "numeric" : "decimal"}
                    placeholder={l.produto.unidade}
                    onChange={(e) => setLinhas((ls) => ls.map((x, j) => (j === i ? { ...x, quantidade: e.target.value } : x)))}
                    className={`num min-h-11 rounded-xl border bg-superficie px-3 text-right ${l.quantidade && erros[i] ? "border-perigo" : "border-borda"}`}
                  />
                </div>
                {l.quantidade && erros[i] ? <p className="text-xs text-perigo">{erros[i]}</p> : null}
                {tipo === "SAIDA" && l.quantidade && !erros[i] && saldoMarca - lerQuantidade(l.quantidade)! < 0 ? (
                  <p className="text-xs font-semibold text-perigo">
                    Atenção: {nomeMarca(l.marcaId)} vai ficar com {qtd(saldoMarca - lerQuantidade(l.quantidade)!)}
                  </p>
                ) : null}
              </div>
            );
          })}
        </Cartao>
      ) : null}

      {negativos.length ? <Aviso tipo="erro">{negativos.length === 1 ? "1 item vai deixar a marca com saldo negativo." : `${negativos.length} itens vão deixar a marca com saldo negativo.`}</Aviso> : null}
      {estado.erro ? <Aviso tipo="erro">{estado.erro}</Aviso> : null}
      {estado.ok ? <Aviso tipo="ok">{estado.ok}</Aviso> : null}

      <Botao
        type="button"
        onClick={enviar}
        className="w-full text-base"
        disabled={enviando || !linhas.length || !documento.trim() || linhas.some((l) => !l.quantidade)}
        variante={negativos.length ? "perigo" : "primario"}
      >
        {enviando ? "Lançando…" : `Lançar ${linhas.length} ${linhas.length === 1 ? "item" : "itens"}${negativos.length ? " (com saldo negativo)" : ""}`}
      </Botao>
      <p className="text-center text-xs text-texto-suave">O lote é tudo ou nada: se um item tiver erro, nenhum é gravado.</p>
    </div>
  );
}
