import { NextResponse } from "next/server";
import { normalizarBusca } from "@/lib/offline/banco";
import { lancaEstoque } from "@/lib/papeis";
import { obterSessao } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const dynamic = "force-dynamic";

/** Catálogo leve (sem custo) para lançar estoque sem internet. Só para quem lança estoque. */
export async function GET() {
  const s = await obterSessao();
  if (!s || !s.ativo || !lancaEstoque(s.papel)) return NextResponse.json({ erro: "Acesso negado" }, { status: 403 });
  const supabase = await clienteServidor();
  const produtos: Array<{ id: string | null; codigo: string | null; descricao: string | null; unidade: string | null; por_marca: unknown }> = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase
      .from("estoque_produtos")
      .select("id, codigo, descricao, unidade, por_marca, ativo")
      .eq("ativo", true)
      .order("descricao")
      .range(de, de + 999);
    if (error) return NextResponse.json({ erro: error.message }, { status: 500 });
    produtos.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  const { data: marcas } = await supabase.from("marcas").select("id, nome").eq("ativa", true).order("prioridade");
  return NextResponse.json(
    {
      usuario: s.usuarioId,
      baixadoEm: new Date().toISOString(),
      marcas: marcas ?? [],
      produtos: produtos.map((p) => ({
        id: p.id,
        codigo: p.codigo,
        descricao: p.descricao,
        unidade: p.unidade,
        porMarca: p.por_marca ?? {},
        busca: normalizarBusca(`${p.codigo} ${p.descricao}`),
      })),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
