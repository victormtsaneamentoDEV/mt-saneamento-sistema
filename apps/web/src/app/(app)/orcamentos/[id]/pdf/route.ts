import { NextResponse, type NextRequest } from "next/server";
import { carregarOrcamento, montarDadosProposta } from "@/lib/orcamentos";
import { veCusto } from "@/lib/papeis";
import { nomeArquivo } from "@/lib/proposta/dados";
import { gerarPdfProposta } from "@/lib/proposta/pdf";
import { obterSessao } from "@/lib/sessao";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** PDF da proposta, com o nome de arquivo no padrão "PROPOSTA - EMPRESA - NÚMERO - DD.MM.AAAA.pdf". */
export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const s = await obterSessao();
  if (!s || !s.ativo || !veCusto(s.papel)) return new NextResponse("Acesso negado", { status: 403 });
  const dados = await carregarOrcamento(Number((await params).id));
  if (!dados) return new NextResponse("Orçamento não encontrado", { status: 404 });
  const proposta = montarDadosProposta(dados.orc, dados.itens, dados.vendedor);
  let pdf: Buffer;
  try {
    pdf = await gerarPdfProposta(proposta);
  } catch (e) {
    console.error("Falha ao gerar PDF da proposta", dados.orc.id, e);
    return new NextResponse("Não foi possível gerar o PDF desta proposta. Tente de novo; se continuar, avise o administrador.", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  const nome = nomeArquivo(proposta);
  const ascii = nome.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\x20-\x7e]/g, "_");
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(nome)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
