import { NextResponse } from "next/server";
import { obterSessao } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const dynamic = "force-dynamic";

/** Baixa o XML de uma NF guardada no pedido de compra (o RLS só deixa Admin/Gerente/Estoque ler). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await obterSessao();
  if (!s?.ativo) return new NextResponse("Sem acesso", { status: 403 });
  const id = Number((await params).id);
  if (!(id > 0)) return new NextResponse("Nota inválida", { status: 400 });
  const supabase = await clienteServidor();
  const { data: n } = await supabase.from("compra_notas").select("numero, xml").eq("id", id).maybeSingle();
  if (!n) return new NextResponse("Nota não encontrada", { status: 404 });
  return new NextResponse(n.xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Content-Disposition": `attachment; filename="NF-${n.numero.replace(/[^\w-]/g, "")}.xml"`,
    },
  });
}
