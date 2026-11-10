"use client";

import { useState, useTransition } from "react";
import { SeletorProduto } from "@/components/seletor-produto";
import { Aviso, Cartao, cx } from "@/components/ui";
import { qtd } from "@/lib/formato";
import { NOME_SITUACAO, type SituacaoItem } from "@/lib/pedidos";
import { definirItem, disponibilidadeProduto } from "../acoes";

interface Item {
  id: number;
  descricao: string;
  quantidade: number;
  unidade: string;
  situacao: SituacaoItem;
  produtoId: string | null;
  reservas: Array<{ marca: string; quantidade: number; baixada: boolean }>;
}

const COR: Record<SituacaoItem, string> = {
  PENDENTE: "bg-alerta-fundo text-alerta",
  ESTOQUE: "bg-ok-fundo text-ok",
  ENCOMENDAR: "bg-superficie-2 text-marca",
  FABRICAR: "bg-superficie-2 text-marca",
};

type Disp = Awaited<ReturnType<typeof disponibilidadeProduto>>;

export function ItensPedido({ pedidoId, itens, editavel }: { pedidoId: number; itens: Item[]; editavel: boolean }) {
  // Itens pendentes já abrem com as opções (é o que falta fazer); os outros abrem em "Alterar".
  const [abertos, setAbertos] = useState<Set<number>>(() => new Set(editavel ? itens.filter((i) => i.situacao === "PENDENTE").map((i) => i.id) : []));
  const abrir = (id: number, sim: boolean) =>
    setAbertos((a) => {
      const n = new Set(a);
      if (sim) n.add(id);
      else n.delete(id);
      return n;
    });
  return (
    <Cartao className="divide-y divide-borda">
      {itens.map((i) => (
        <div key={i.id} className={cx("px-4 py-3.5", editavel && i.situacao === "PENDENTE" && "bg-alerta-fundo/40")}>
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{i.descricao}</p>
              <p className="text-xs text-texto-suave">
                {qtd(i.quantidade)} {i.unidade}
                {i.reservas.length
                  ? ` · ${i.reservas.map((r) => `${r.baixada ? "baixado" : "reservado"} ${qtd(r.quantidade)} ${r.marca}`).join(", ")}`
                  : ""}
              </p>
            </div>
            <span className={cx("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold", COR[i.situacao])}>{NOME_SITUACAO[i.situacao]}</span>
          </div>
          {editavel ? (
            abertos.has(i.id) ? (
              <Definir pedidoId={pedidoId} item={i} fechar={() => abrir(i.id, false)} />
            ) : (
              <button type="button" onClick={() => abrir(i.id, true)} className="mt-1 text-sm font-medium text-marca">
                {i.situacao === "PENDENTE" ? "Definir de onde sai" : "Alterar"}
              </button>
            )
          ) : null}
        </div>
      ))}
    </Cartao>
  );
}

function Definir({ pedidoId, item, fechar }: { pedidoId: number; item: Item; fechar: () => void }) {
  const [produto, setProduto] = useState<{ id: string; rotulo: string } | null>(item.produtoId ? { id: item.produtoId, rotulo: "Produto do orçamento" } : null);
  const [disp, setDisp] = useState<Disp | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();

  function escolherProduto(id: string, rotulo: string) {
    setProduto({ id, rotulo });
    setDisp(null);
    iniciar(async () => setDisp(await disponibilidadeProduto(id)));
  }

  function salvar(situacao: SituacaoItem, marcaId?: number) {
    setErro(null);
    iniciar(async () => {
      const r = await definirItem({ itemId: item.id, pedidoId, situacao, produtoId: produto?.id, marcaId });
      if (r.erro) setErro(r.erro);
      else fechar();
    });
  }

  return (
    <div className="mt-2 space-y-3 rounded-xl border border-borda p-3">
      <div className="flex flex-wrap gap-2">
        <BotaoSit onClick={() => salvar("ENCOMENDAR")} disabled={ocupado}>
          Encomendar
        </BotaoSit>
        <BotaoSit onClick={() => salvar("FABRICAR")} disabled={ocupado}>
          Fabricar
        </BotaoSit>
        <BotaoSit onClick={fechar} disabled={ocupado}>
          Fechar
        </BotaoSit>
      </div>
      <div>
        <p className="mb-1 text-sm font-medium">Sai do estoque</p>
        {produto ? (
          <div className="space-y-2">
            <p className="text-sm">
              {produto.rotulo}{" "}
              <button type="button" className="text-marca" onClick={() => (setProduto(null), setDisp(null))}>
                trocar
              </button>
            </p>
            {disp === null ? (
              <button type="button" className="text-sm font-medium text-marca" disabled={ocupado} onClick={() => escolherProduto(produto.id, produto.rotulo)}>
                {ocupado ? "Consultando…" : "Ver saldo por marca"}
              </button>
            ) : disp.length === 0 ? (
              <p className="text-sm text-texto-suave">Sem saldo em nenhuma marca.</p>
            ) : (
              <ul className="space-y-1">
                {disp.map((d) => (
                  <li key={d.marcaId}>
                    <button
                      type="button"
                      disabled={ocupado || d.disponivel < item.quantidade}
                      onClick={() => salvar("ESTOQUE", d.marcaId)}
                      className="flex w-full items-center justify-between rounded-lg border border-borda px-3 py-2 text-left text-sm disabled:opacity-50"
                    >
                      <span className="font-medium">{d.marca}</span>
                      <span className="num text-xs text-texto-suave">
                        disponível {qtd(d.disponivel)} (saldo {qtd(d.saldo)}, reservado {qtd(d.reservado)})
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <SeletorProduto aoEscolher={(x) => escolherProduto(x.id, `${x.codigo} — ${x.descricao}`)} />
        )}
      </div>
      {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
    </div>
  );
}

function BotaoSit(p: React.ComponentProps<"button">) {
  return <button type="button" className="rounded-full border border-borda bg-superficie px-3 py-1.5 text-sm font-medium disabled:opacity-50" {...p} />;
}
