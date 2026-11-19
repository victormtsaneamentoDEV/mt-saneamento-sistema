import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Titulo } from "@/components/ui";
import { configPedidoPam, tabelaPamVigente } from "@/lib/compras/dados-pedido";
import { fazPedidoPam } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { dataBr } from "../status";
import { FormPedidoPam } from "./form";

export const metadata: Metadata = { title: "Pedido de compra PAM" };
export const dynamic = "force-dynamic";

export default async function PedidoPam() {
  const s = await exigirSessaoAtiva();
  if (!fazPedidoPam(s.papel)) redirect("/estoque/compras");
  const supabase = await clienteServidor();
  const [{ data: sugestao }, cfg, tab] = await Promise.all([supabase.rpc("sugestao_pedido_pam"), configPedidoPam(), tabelaPamVigente()]);
  return (
    <>
      <Titulo voltar="/estoque/compras">Pedido de compra PAM</Titulo>
      <p className="mb-4 text-sm text-texto-suave">
        Já vêm os itens que estão acabando (saldo no mínimo ou abaixo, descontando o que já está a caminho). Coloque só as quantidades — item sem
        quantidade fica de fora. Preços da tabela PAM de {dataBr(tab?.emitida) ?? "—"} com o desconto que você escolher abaixo. Ao gerar, a
        compra fica a caminho e o pedido sai em Excel e PDF no modelo da MT.
      </p>
      <FormPedidoPam
        descontoPadrao={cfg.desconto}
        sugestao={(sugestao ?? []).map((x) => ({
          produtoId: x.produto_id,
          codigo: x.codigo_sap,
          descricao: x.descricao,
          figura: x.figura ?? "",
          unidade: x.unidade,
          pn: x.pn,
          saldo: Number(x.saldo),
          minimo: Number(x.estoque_minimo),
          aCaminho: Number(x.a_caminho),
          preco: x.preco_tabela !== null ? Number(x.preco_tabela) : null,
        }))}
      />
    </>
  );
}
