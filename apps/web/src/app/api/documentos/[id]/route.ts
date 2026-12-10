import { NextResponse } from "next/server";
import { obterSessao } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const dynamic = "force-dynamic";

/** Abre o arquivo de um documento da empresa (link assinado de 2 minutos; o bucket é privado). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await obterSessao();
  if (!s?.ativo || !["admin", "gerente", "vendas", "financeiro"].includes(s.papel)) return new NextResponse("Sem acesso", { status: 403 });
  const id = Number((await params).id);
  if (!(id > 0)) return new NextResponse("Documento inválido", { status: 400 });
  const supabase = await clienteServidor();
  const { data: d } = await supabase.from("documentos_empresa").select("arquivo").eq("id", id).maybeSingle();
  if (!d?.arquivo) return new NextResponse("Documento sem arquivo", { status: 404 });
  const { data: link } = await supabase.storage.from("documentos-empresa").createSignedUrl(d.arquivo, 120);
  if (!link?.signedUrl) return new NextResponse("Não deu para abrir o arquivo", { status: 500 });
  return NextResponse.redirect(link.signedUrl);
}
