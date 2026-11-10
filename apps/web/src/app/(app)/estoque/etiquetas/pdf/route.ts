import { NextResponse, type NextRequest } from "next/server";
import { codigoBarrasValido } from "@mt-saneamento/regras";
import { gerarPdfEtiquetas, type Etiqueta } from "@/lib/etiquetas/pdf";
import { obterSessao } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** ?categoria=ID&comSaldo=1 ou ?codigos=A,B,C · &copias=1..10 · &pular=0..23 · &marca=1 (mostra a marca com mais saldo) */
export async function GET(req: NextRequest) {
  const s = await obterSessao();
  if (!s?.ativo) return new NextResponse("Acesso negado", { status: 403 });
  const q = req.nextUrl.searchParams;
  const supabase = await clienteServidor();
  const copias = Math.min(10, Math.max(1, Number(q.get("copias")) || 1));
  const pular = Math.min(23, Math.max(0, Number(q.get("pular")) || 0));
  const codigos = (q.get("codigos") ?? "").split(",").map((c) => c.trim()).filter(Boolean).slice(0, 500);
  const categoria = Number(q.get("categoria")) || null;
  if (!codigos.length && !categoria) return new NextResponse("Escolha uma categoria ou produtos.", { status: 400 });

  const linhas: Array<{ codigo: string | null; descricao: string | null; unidade: string | null; saldo: number | null; por_marca: unknown }> = [];
  for (let de = 0; ; de += 1000) {
    let c = supabase.from("estoque_produtos").select("codigo, descricao, unidade, saldo, por_marca, categoria_id, ativo").eq("ativo", true).order("descricao");
    c = codigos.length ? c.in("codigo", codigos) : c.eq("categoria_id", categoria!);
    if (q.get("comSaldo") === "1") c = c.gt("saldo", 0);
    const { data, error } = await c.range(de, de + 999);
    if (error) return new NextResponse("Erro ao buscar produtos.", { status: 500 });
    linhas.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  // Mantém a ordem pedida quando vem lista de códigos.
  if (codigos.length) linhas.sort((a, b) => codigos.indexOf(a.codigo!) - codigos.indexOf(b.codigo!));
  const invalidos = linhas.filter((l) => !codigoBarrasValido(l.codigo ?? ""));
  const etiquetas: Etiqueta[] = [];
  for (const l of linhas) {
    if (!codigoBarrasValido(l.codigo ?? "")) continue;
    const marcas = Object.entries((l.por_marca ?? {}) as Record<string, number>).sort((a, b) => b[1] - a[1]);
    const e = { codigo: l.codigo!, descricao: l.descricao ?? "", unidade: l.unidade ?? "", marca: q.get("marca") === "1" && marcas[0]?.[1] ? marcas[0][0] : undefined };
    for (let i = 0; i < copias; i++) etiquetas.push(e);
  }
  if (!etiquetas.length) return new NextResponse("Nenhum produto para etiquetar com esses filtros.", { status: 404 });
  const pdf = await gerarPdfEtiquetas(etiquetas, pular);
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="Etiquetas MT Saneamento.pdf"`,
      "Cache-Control": "private, no-store",
      ...(invalidos.length ? { "X-Codigos-Ignorados": String(invalidos.length) } : {}),
    },
  });
}
