import { NextResponse } from "next/server";
import { carregarPedido, nomeArquivoPedido } from "@/lib/compras/dados-pedido";
import { gerarExcelPedido } from "@/lib/compras/pedido-pam";
import { gerarPdfPedido } from "@/lib/compras/pedido-pdf";
import { veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** /estoque/compras/[id]/pedido?formato=xlsx|pdf — pedido de compra no modelo da MT. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await exigirSessaoAtiva();
  if (!veCusto(s.papel)) return new NextResponse("Sem permissão para ver o pedido com preços.", { status: 403 });
  const id = Number((await params).id);
  const formato = new URL(req.url).searchParams.get("formato") === "pdf" ? "pdf" : "xlsx";
  // Rascunho sem número: ao gerar o PDF/Excel já reserva o número do pedido (Victor, 26/11/2026: "ao invés de na hora que
  // gerar o PDF ficar o pedido no rascunho"). Continua rascunho; ao confirmar mantém o mesmo número.
  if (Number.isInteger(id)) {
    const supabase = await clienteServidor();
    const { data: c } = await supabase.from("compras").select("status, numero_pedido, desconto").eq("id", id).maybeSingle();
    if (c?.status === "RASCUNHO" && c.numero_pedido === null && c.desconto !== null)
      await supabase.rpc("numerar_pedido_compra", { compra: id, desconto: Number(c.desconto) });
  }
  const p = Number.isInteger(id) ? await carregarPedido(id) : null;
  if (!p) return new NextResponse("Pedido não encontrado (a compra precisa ser pedido PAM).", { status: 404 });
  const nome = p.compra.numero_pedido
    ? nomeArquivoPedido(p.compra.numero_pedido, p.compra.ano_pedido!, formato)
    : `PEDIDO DE COMPRA - RASCUNHO ${p.compra.id} - SG.${formato}`;
  const corpo =
    formato === "pdf"
      ? await gerarPdfPedido({
          numero: p.dados.numero,
          dataExtenso: p.dados.data.toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba", weekday: "long", day: "2-digit", month: "long", year: "numeric" }),
          linhas: p.calc.linhas,
          pesoKg: p.calc.pesoKg,
          total: p.calc.total,
          condicoes: p.dados.condicoes,
        })
      : await gerarExcelPedido(p.dados, p.tabela);
  return new NextResponse(new Uint8Array(corpo), {
    headers: {
      "Content-Type": formato === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      // Nome simples (sem acento) para navegadores antigos + nome completo em UTF-8.
      "Content-Disposition": `attachment; filename="${nome.replace("Nº", "N")}"; filename*=UTF-8''${encodeURIComponent(nome)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
