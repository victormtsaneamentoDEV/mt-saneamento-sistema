import { NextResponse } from "next/server";
import { obterSessao } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const dynamic = "force-dynamic";

/** Baixa o XML (?tipo=xml) ou a DANFE (?tipo=pdf) de uma nota anexada ao pedido (link assinado de 2 minutos). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await obterSessao();
  if (!s?.ativo) return new NextResponse("Sem acesso", { status: 403 });
  const id = Number((await params).id);
  if (!(id > 0)) return new NextResponse("Nota inválida", { status: 400 });
  const tipo = new URL(req.url).searchParams.get("tipo") === "pdf" ? "pdf" : "xml";
  const supabase = await clienteServidor();
  const { data: n } = await supabase.from("pedido_notas").select("numero, xml_path, pdf_path").eq("id", id).maybeSingle();
  const caminho = tipo === "pdf" ? n?.pdf_path : n?.xml_path;
  if (!n || !caminho) return new NextResponse("Arquivo não encontrado", { status: 404 });
  const { data: link } = await supabase.storage
    .from("notas-pedido")
    .createSignedUrl(caminho, 120, { download: `NF-${n.numero}.${tipo}` });
  if (!link?.signedUrl) return new NextResponse("Sem acesso ao arquivo", { status: 403 });
  return NextResponse.redirect(link.signedUrl);
}
