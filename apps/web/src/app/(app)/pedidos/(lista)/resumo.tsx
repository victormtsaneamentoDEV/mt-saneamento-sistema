import Link from "next/link";
import { Cartao, cx } from "@/components/ui";
import { moeda, qtd } from "@/lib/formato";
import { NOME_SITUACAO, vePagamentos, type SituacaoItem } from "@/lib/pedidos";
import type { Papel } from "@/lib/papeis";
import { clienteServidor } from "@/lib/supabase/servidor";
import { Progresso } from "../[id]/etapas";

const COR_SIT: Record<SituacaoItem, string> = {
  PENDENTE: "bg-alerta-fundo text-alerta",
  ESTOQUE: "bg-ok-fundo text-ok",
  ENCOMENDAR: "bg-marca-suave text-marca",
  FABRICAR: "bg-marca-suave text-marca",
};

/** Resumo do pedido escolhido, ao lado da tabela (computador). */
export async function ResumoPedido({ id, papel, mostraValor }: { id: number; papel: Papel; mostraValor: boolean }) {
  const supabase = await clienteServidor();
  const vePag = vePagamentos(papel);
  const [{ data: p }, { data: itens }, { data: pags }] = await Promise.all([
    supabase.from("pedidos").select("id, numero, cliente_nome, etapa, total, prazo_entrega").eq("id", id).maybeSingle(),
    supabase.from("pedido_itens").select("id, descricao, quantidade, unidade, situacao").eq("pedido_id", id).order("ordem"),
    vePag ? supabase.from("pedido_pagamentos").select("tipo, numero, valor, recebido_em").eq("pedido_id", id) : Promise.resolve({ data: null }),
  ]);
  if (!p) return null;
  const entrada = (pags ?? []).find((x) => x.tipo === "ENTRADA" || x.tipo === "A_VISTA");
  const parcelas = (pags ?? []).filter((x) => x.tipo === "PARCELA");
  return (
    <Cartao className="sticky top-20 overflow-hidden" aria-label={`Pedido ${p.numero}`}>
      <div className="space-y-3 border-b border-borda p-5">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-texto-suave">Pedido {p.numero}</p>
            <p className="text-lg font-bold leading-snug">{p.cliente_nome || "Sem cliente"}</p>
          </div>
          {mostraValor ? <p className="num text-lg font-bold">{moeda(p.total)}</p> : null}
        </div>
        <Progresso etapa={p.etapa} temFabricar={(itens ?? []).some((i) => i.situacao === "FABRICAR")} />
      </div>
      <ul className="divide-y divide-borda px-5">
        {(itens ?? []).slice(0, 8).map((i) => (
          <li key={i.id} className="flex items-center gap-2 py-2.5 text-sm">
            <span className="min-w-0 flex-1 truncate">{i.descricao}</span>
            <span className="num shrink-0 text-texto-suave">
              {qtd(i.quantidade)} {i.unidade}
            </span>
            <span className={cx("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold", COR_SIT[i.situacao])}>{NOME_SITUACAO[i.situacao]}</span>
          </li>
        ))}
        {(itens?.length ?? 0) > 8 ? <li className="py-2 text-xs text-texto-suave">+ {itens!.length - 8} itens</li> : null}
      </ul>
      {vePag ? (
        <div className="grid grid-cols-2 gap-3 border-t border-borda px-5 py-3 text-[13px]">
          <div>
            <p className="text-texto-suave">{entrada?.tipo === "A_VISTA" ? "À vista" : "Entrada"}</p>
            <p className="num font-semibold">{entrada ? `${moeda(entrada.valor)} · ${entrada.recebido_em ? "recebida" : "a receber"}` : "não lançada"}</p>
          </div>
          <div>
            <p className="text-texto-suave">Parcelas</p>
            <p className="num font-semibold">{parcelas.length ? `${parcelas.length} × ${moeda(parcelas[0]!.valor)}` : "—"}</p>
          </div>
        </div>
      ) : null}
      <div className="border-t border-borda p-4">
        <Link href={`/pedidos/${p.id}`} className="flex min-h-11 items-center justify-center rounded-xl bg-marca text-sm font-semibold text-sobre-marca hover:bg-marca-forte">
          Abrir pedido
        </Link>
      </div>
    </Cartao>
  );
}
