import { NextResponse } from "next/server";
import { gerarDanfe } from "@/lib/nota-fiscal/danfe";
import { obterSessao } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** DANFE (PDF) da nota fiscal de TESTE emitida pelo sistema. Rascunho sai como prévia. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await obterSessao();
  if (!s?.ativo) return new NextResponse("Sem acesso", { status: 403 });
  const id = Number((await params).id);
  if (!(id > 0)) return new NextResponse("Nota inválida", { status: 400 });
  const supabase = await clienteServidor();
  const { data: n } = await supabase.from("notas_fiscais").select("*").eq("id", id).maybeSingle();
  if (!n) return new NextResponse("Nota não encontrada", { status: 404 });
  const { data: itens } = await supabase.from("notas_fiscais_itens").select("*").eq("nota_id", id).order("ordem");
  let pdf: Buffer;
  try {
    pdf = await gerarDanfe(n, itens ?? []);
  } catch (e) {
    console.error("Falha ao gerar DANFE de teste", id, e);
    return new NextResponse("O PDF não saiu. Tente de novo.", { status: 500 });
  }
  const nome = n.numero ? `NF-TESTE-${n.numero}.pdf` : `NF-TESTE-previa-${id}.pdf`;
  return new NextResponse(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${nome}"`, "Cache-Control": "private, no-store" },
  });
}
