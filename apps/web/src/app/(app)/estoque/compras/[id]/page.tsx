import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cartao, Titulo, cx } from "@/components/ui";
import { dataHora, moeda, qtd } from "@/lib/formato";
import { fazPedidoPam, lancaEstoque, registraCompra, veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { FileSpreadsheet, FileText } from "lucide-react";
import { nomeArquivoPedido, numeroPedido } from "@/lib/compras/dados-pedido";
import { COR_STATUS, NOME_STATUS, dataBr } from "../status";
import { DescontoPedido } from "./desconto";
import { Receber } from "./receber";
import { ConfirmarRascunho, DescontoItem } from "./rascunho";

export const metadata: Metadata = { title: "Compra" };
export const dynamic = "force-dynamic";

export default async function Compra({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const s = await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  const [{ data: c }, { data: itens }, { data: movs }] = await Promise.all([
    supabase.from("compras").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("compra_itens")
      .select("id, ordem, quantidade, recebido, custo_com_ipi, desconto, produto_id, marca_id, produtos(codigo, codigo_sap, codigo_original, descricao, unidade), marcas(nome)")
      .eq("compra_id", id)
      .order("ordem"),
    supabase
      .from("movimentos")
      .select("documento, ocorrido_em, quantidade, produto_id, marca_id")
      .like("motivo", `Compra nº ${id} — %`)
      .order("ocorrido_em"),
  ]);
  if (!c) notFound();
  // Códigos do fornecedor já ligados aos produtos (das notas de compra), para achar o item ao anexar o XML.
  const { data: codForn } = await supabase
    .from("produto_codigos_fornecedor")
    .select("codigo, produto_id")
    .in("produto_id", (itens ?? []).map((i) => i.produto_id));
  const aberta = c.status === "PEDIDO" || c.status === "PARCIAL";
  const custo = veCusto(s.papel);
  const lista = itens ?? [];
  const total = lista.reduce((a, i) => a + (i.custo_com_ipi === null ? 0 : Number(i.custo_com_ipi) * Number(i.quantidade)), 0);
  // Valor cheio de tabela (antes dos descontos), para a prévia do desconto do pedido todo.
  const cheio = lista.reduce((a, i) => a + (i.custo_com_ipi === null ? 0 : (Number(i.custo_com_ipi) / (1 - Number(i.desconto ?? c?.desconto ?? 0))) * Number(i.quantidade)), 0);
  // NFs de cada item (o mesmo item pode chegar em várias notas).
  const nfsDoItem = (produto: string, marca: number) =>
    (movs ?? [])
      .filter((m) => m.produto_id === produto && m.marca_id === marca)
      .map((m) => `${m.documento}: ${qtd(m.quantidade)}`)
      .join(" · ");
  const notas = [...new Map((movs ?? []).map((m) => [m.documento, m.ocorrido_em])).entries()];

  return (
    <>
      <Titulo voltar="/estoque/compras">Compra nº {c.id}</Titulo>
      <Cartao className="mb-4 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-lg font-bold">{c.fornecedor}</p>
            {c.numero_pedido && c.ano_pedido ? (
              <p className="text-sm font-semibold text-marca">Pedido de compra Nº {numeroPedido(c.numero_pedido, c.ano_pedido)}</p>
            ) : null}
            <p className="text-xs text-texto-suave">Registrada em {dataHora(c.criado_em)}</p>
          </div>
          <span className={cx("rounded-full px-2.5 py-1 text-xs font-semibold", COR_STATUS[c.status])}>{NOME_STATUS[c.status]}</span>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-borda pt-3 text-sm">
          <div>
            <dt className="text-texto-suave">Pedido no fornecedor</dt>
            <dd className="font-medium">{c.pedido_fornecedor ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-texto-suave">Previsão de chegada</dt>
            <dd className="font-medium">{dataBr(c.previsao) ?? "—"}</dd>
          </div>
          {custo && total > 0 ? (
            <div>
              <dt className="text-texto-suave">Valor (itens com custo)</dt>
              <dd className="num font-medium">{moeda(total)}</dd>
            </div>
          ) : null}
          {notas.length ? (
            <div>
              <dt className="text-texto-suave">Notas recebidas</dt>
              <dd className="font-medium">{notas.map(([nf, quando]) => `${nf} (${dataHora(quando)})`).join(" · ")}</dd>
            </div>
          ) : null}
          {c.observacoes ? (
            <div className="col-span-2">
              <dt className="text-texto-suave">Observações</dt>
              <dd>{c.observacoes}</dd>
            </div>
          ) : null}
        </dl>
      </Cartao>

      {c.status === "RASCUNHO" && fazPedidoPam(s.papel) ? <ConfirmarRascunho compraId={c.id} /> : null}
      {c.desconto !== null && (c.status === "PEDIDO" || c.status === "RASCUNHO") && fazPedidoPam(s.papel) && !lista.some((i) => Number(i.recebido) > 0) ? (
        <DescontoPedido key={`${c.desconto}-${total}`} compraId={c.id} desconto={Number(c.desconto)} total={total} cheio={cheio} />
      ) : null}
      {(c.numero_pedido || (c.status === "RASCUNHO" && c.desconto !== null)) && custo ? (
        <div className="mb-4 grid grid-cols-2 gap-2">
          <a
            href={`/estoque/compras/${c.id}/pedido?formato=xlsx`}
            download={c.numero_pedido ? nomeArquivoPedido(c.numero_pedido, c.ano_pedido!, "xlsx") : `PEDIDO DE COMPRA - RASCUNHO ${c.id} - SG.xlsx`}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-marca px-3 text-sm font-semibold text-sobre-marca"
          >
            <FileSpreadsheet className="size-5" aria-hidden /> Baixar Excel
          </a>
          <a
            href={`/estoque/compras/${c.id}/pedido?formato=pdf`}
            download={c.numero_pedido ? nomeArquivoPedido(c.numero_pedido, c.ano_pedido!, "pdf") : `PEDIDO DE COMPRA - RASCUNHO ${c.id} - SG.pdf`}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-borda-forte bg-superficie px-3 text-sm font-semibold"
          >
            <FileText className="size-5 text-marca" aria-hidden /> Baixar PDF
          </a>
        </div>
      ) : null}

      <h2 className="mb-3 text-[17px] font-semibold">Itens</h2>
      <Cartao className="mb-4 divide-y divide-borda">
        {lista.map((i) => {
          const falta = Number(i.quantidade) - Number(i.recebido);
          return (
            <div key={i.id} className="flex items-center gap-3 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <Link href={`/estoque/${encodeURIComponent(i.produtos?.codigo ?? "")}`} className="block truncate text-sm font-medium hover:text-marca">
                  {i.produtos?.descricao}
                </Link>
                <p className="text-xs text-texto-suave">
                  {i.produtos?.codigo} · {i.marcas?.nome}
                  {custo && i.custo_com_ipi !== null ? ` · ${moeda(i.custo_com_ipi)} un.` : ""}
                  {custo && c.desconto !== null ? ` · desc. ${(Math.round(Number(i.desconto ?? c.desconto) * 1e6) / 1e4).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%${i.desconto !== null ? " (do item)" : ""}` : ""}
                </p>
                {c.desconto !== null && (c.status === "RASCUNHO" || c.status === "PEDIDO") && Number(i.recebido) === 0 && fazPedidoPam(s.papel) ? (
                  <DescontoItem key={`${i.desconto}`} itemId={i.id} compraId={c.id} proprio={i.desconto === null ? null : Number(i.desconto)} doPedido={Number(c.desconto)} />
                ) : null}
              </div>
              <div className="num shrink-0 text-right text-sm">
                <p className="font-semibold">
                  {qtd(i.recebido)} / {qtd(i.quantidade)} {i.produtos?.unidade}
                </p>
                <p className={cx("text-xs", falta > 0 && aberta ? "text-alerta" : "text-texto-suave")}>
                  {falta > 0 ? (aberta ? `falta ${qtd(falta)}` : `não veio ${qtd(falta)}`) : "chegou tudo"}
                </p>
                {nfsDoItem(i.produto_id, i.marca_id) ? <p className="text-xs text-texto-suave">{nfsDoItem(i.produto_id, i.marca_id)}</p> : null}
              </div>
            </div>
          );
        })}
      </Cartao>

      {aberta ? (
        <Receber
          // Depois de cada entrada o quadro recomeça com o que falta (senão ficaria a quantidade digitada antes).
          key={lista.map((i) => `${i.id}:${i.recebido}`).join("|")}
          compraId={c.id}
          itens={lista
            .filter((i) => Number(i.quantidade) > Number(i.recebido))
            .map((i) => ({
              id: i.id,
              descricao: i.produtos?.descricao ?? "",
              unidade: i.produtos?.unidade ?? "UN",
              falta: Number(i.quantidade) - Number(i.recebido),
              codigos: [
                i.produtos?.codigo,
                i.produtos?.codigo_sap,
                i.produtos?.codigo_original,
                ...(codForn ?? []).filter((f) => f.produto_id === i.produto_id).map((f) => f.codigo),
              ].filter((x): x is string => !!x),
            }))}
          podeReceber={lancaEstoque(s.papel)}
          podeCancelar={registraCompra(s.papel)}
        />
      ) : null}
    </>
  );
}
