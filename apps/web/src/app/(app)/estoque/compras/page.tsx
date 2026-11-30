import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, FileSpreadsheet, Plus, Truck } from "lucide-react";
import { Cartao, Titulo, cx } from "@/components/ui";
import { dataHora, qtd } from "@/lib/formato";
import { fazPedidoPam, registraCompra } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { COR_STATUS, NOME_STATUS, dataBr as data } from "./status";

export const metadata: Metadata = { title: "Compras" };
export const dynamic = "force-dynamic";

export default async function Compras() {
  const s = await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  const { data: compras } = await supabase
    .from("compras")
    .select("id, fornecedor, pedido_fornecedor, previsao, status, criado_em, numero_pedido, ano_pedido, compra_itens(quantidade, recebido)")
    .order("id", { ascending: false })
    .limit(100);
  const abertas = (compras ?? []).filter((c) => c.status === "RASCUNHO" || c.status === "PEDIDO" || c.status === "PARCIAL");
  const fechadas = (compras ?? []).filter((c) => c.status === "RECEBIDA" || c.status === "CANCELADA").slice(0, 30);
  const hoje = new Date().toISOString().slice(0, 10);

  const Linha = ({ c }: { c: NonNullable<typeof compras>[number] }) => {
    const itens = c.compra_itens ?? [];
    const pedido = itens.reduce((a, i) => a + Number(i.quantidade), 0);
    const chegou = itens.reduce((a, i) => a + Number(i.recebido), 0);
    const atrasada = (c.status === "PEDIDO" || c.status === "PARCIAL") && c.previsao && c.previsao < hoje;
    return (
      <Link href={`/estoque/compras/${c.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-superficie-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {c.numero_pedido ? `Pedido ${String(c.numero_pedido).padStart(3, "0")}/${c.ano_pedido}` : `Compra nº ${c.id}`} · {c.fornecedor}
          </p>
          <p className="truncate text-xs text-texto-suave">
            {dataHora(c.criado_em)} · {itens.length} {itens.length === 1 ? "item" : "itens"}
            {c.pedido_fornecedor ? ` · pedido ${c.pedido_fornecedor}` : ""}
            {c.previsao ? ` · previsão ${data(c.previsao)}` : ""}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className={cx("rounded-full px-2 py-0.5 text-xs font-semibold", COR_STATUS[c.status])}>{NOME_STATUS[c.status]}</span>
            {atrasada ? <span className="rounded-full bg-perigo-fundo px-2 py-0.5 text-xs font-semibold text-perigo">Atrasada</span> : null}
            {c.status === "PARCIAL" ? (
              <span className="num text-xs text-texto-suave">
                chegou {qtd(chegou)} de {qtd(pedido)}
              </span>
            ) : null}
          </div>
        </div>
        <ChevronRight className="size-4 text-texto-suave" aria-hidden />
      </Link>
    );
  };

  return (
    <>
      <Titulo
        voltar="/estoque"
        acao={
          registraCompra(s.papel) ? (
            <Link
              href="/estoque/compras/nova"
              className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-marca px-3 text-sm font-semibold text-sobre-marca"
            >
              <Plus className="size-4" aria-hidden /> Nova compra
            </Link>
          ) : null
        }
      >
        Compras
      </Titulo>
      <p className="mb-4 text-sm text-texto-suave">
        Pedidos feitos aos fornecedores para abastecer o estoque. Ficam &quot;a caminho&quot; até chegar; quando chegam, a entrada no estoque é
        lançada por aqui.
      </p>

      {fazPedidoPam(s.papel) ? (
        <Link
          href="/estoque/compras/pedido-pam"
          className="mb-5 flex items-center gap-3 rounded-[10px] border border-marca/40 bg-superficie p-4 hover:bg-superficie-2"
        >
          <FileSpreadsheet className="size-7 shrink-0 text-marca" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Pedido de compra PAM</span>
            <span className="block text-xs text-texto-suave">Itens que estão acabando já aparecem. Só pôr as quantidades e baixar em Excel e PDF.</span>
          </span>
          <ChevronRight className="size-4 text-texto-suave" aria-hidden />
        </Link>
      ) : null}

      <h2 className="mb-2 flex items-center gap-1.5 font-semibold">
        <Truck className="size-4 text-marca" aria-hidden /> A caminho ({abertas.length})
      </h2>
      <Cartao className="mb-6 divide-y divide-borda">
        {abertas.map((c) => (
          <Linha key={c.id} c={c} />
        ))}
        {!abertas.length ? <p className="px-4 py-5 text-center text-sm text-texto-suave">Nenhuma compra a caminho.</p> : null}
      </Cartao>

      {fechadas.length ? (
        <>
          <h2 className="mb-3 text-[17px] font-semibold">Recebidas e canceladas</h2>
          <Cartao className="divide-y divide-borda">
            {fechadas.map((c) => (
              <Linha key={c.id} c={c} />
            ))}
          </Cartao>
        </>
      ) : null}
    </>
  );
}
