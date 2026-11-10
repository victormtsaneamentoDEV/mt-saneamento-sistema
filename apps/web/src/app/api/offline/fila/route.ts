import { NextResponse, type NextRequest } from "next/server";
import { validarQuantidade, type Unidade } from "@mt-saneamento/regras";
import { lancaEstoque } from "@/lib/papeis";
import { obterSessao } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Recebe um lançamento feito sem internet. 200 = gravado (ou já estava); 422 = recusado pela regra (fica marcado no aparelho). */
export async function POST(req: NextRequest) {
  const s = await obterSessao();
  if (!s || !s.ativo) return NextResponse.json({ erro: "Entre de novo no sistema para enviar." }, { status: 401 });
  if (!lancaEstoque(s.papel)) return NextResponse.json({ erro: "Seu papel não lança estoque." }, { status: 422 });
  const b = (await req.json().catch(() => null)) as {
    chave?: string;
    tipo?: string;
    motivo?: string;
    documento?: string;
    ocorridoEm?: string;
    itens?: Array<{ produto_id: string; marca_id: number; quantidade: number }>;
  } | null;
  if (!b || !UUID.test(b.chave ?? "") || (b.tipo !== "ENTRADA" && b.tipo !== "SAIDA") || !Array.isArray(b.itens) || !b.itens.length) {
    return NextResponse.json({ erro: "Lançamento inválido." }, { status: 422 });
  }
  if (!b.motivo?.trim()) return NextResponse.json({ erro: "Informe o motivo." }, { status: 422 });
  const supabase = await clienteServidor();
  const { data: prods } = await supabase.from("produtos").select("id, unidade").in("id", b.itens.map((i) => i.produto_id));
  for (const i of b.itens) {
    const u = prods?.find((p) => p.id === i.produto_id)?.unidade;
    if (!u) return NextResponse.json({ erro: "Produto não encontrado." }, { status: 422 });
    const e = validarQuantidade(Number(i.quantidade), u as Unidade);
    if (e) return NextResponse.json({ erro: e }, { status: 422 });
  }
  const quando = b.ocorridoEm && !Number.isNaN(Date.parse(b.ocorridoEm)) ? b.ocorridoEm : undefined;
  const { data, error } = await supabase.rpc("lancar_offline", {
    chave: b.chave!,
    itens: b.itens,
    tipo: b.tipo,
    motivo: b.motivo.trim().slice(0, 200),
    documento: b.documento?.trim().slice(0, 60) || undefined,
    ocorrido_em: quando,
  });
  if (error) return NextResponse.json({ erro: error.message.replace(/\s*\(SQLSTATE.*$/, "") }, { status: 422 });
  return NextResponse.json({ ids: data });
}
