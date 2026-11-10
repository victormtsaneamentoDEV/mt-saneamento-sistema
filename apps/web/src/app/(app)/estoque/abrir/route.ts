import { NextResponse, type NextRequest } from "next/server";
import { obterSessao } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const dynamic = "force-dynamic";

/** Código lido (câmera/leitor) → ficha do produto; se não achar pelo código exato, cai na busca. */
export async function GET(req: NextRequest) {
  const s = await obterSessao();
  if (!s?.ativo) return NextResponse.redirect(new URL("/entrar", req.url));
  const codigo = (req.nextUrl.searchParams.get("codigo") ?? "").trim().slice(0, 60);
  const destino = req.nextUrl.searchParams.get("para") === "lancar" ? "lancar" : "ficha";
  if (!codigo) return NextResponse.redirect(new URL("/estoque", req.url));
  const supabase = await clienteServidor();
  const { data } = await supabase.from("produtos").select("codigo").or(`codigo.eq.${JSON.stringify(codigo)},codigo_sap.eq.${JSON.stringify(codigo)}`).limit(2);
  if (data?.length === 1) {
    const c = encodeURIComponent(data[0]!.codigo);
    return NextResponse.redirect(new URL(destino === "lancar" ? `/estoque/lancar?codigo=${c}` : `/estoque/${c}`, req.url));
  }
  return NextResponse.redirect(new URL(`/estoque?q=${encodeURIComponent(codigo)}`, req.url));
}
