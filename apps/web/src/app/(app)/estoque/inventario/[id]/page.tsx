import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Aviso, Cartao, Titulo } from "@/components/ui";
import { dataHora, qtd } from "@/lib/formato";
import { lancaEstoque } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { AdicionarProduto, Cancelar, Finalizar } from "./acoes-ui";
import { ContagemProduto, type ProdutoContagem } from "./contagem";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: `Inventário #${(await params).id}` };
}

export default async function Inventario({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ contar?: string; ok?: string }>;
}) {
  const id = Number((await params).id);
  const sp = await searchParams;
  const s = await exigirSessaoAtiva();
  const supabase = await clienteServidor();

  const { data: inv } = await supabase
    .from("inventarios")
    .select("id, titulo, status, categoria_id, criado_em, finalizado_em, categorias(nome)")
    .eq("id", id)
    .maybeSingle();
  if (!inv) notFound();
  const aberto = inv.status === "ABERTO";
  const editavel = aberto && lancaEstoque(s.papel);

  const [{ data: marcas }, { data: contagens }, { data: difs }] = await Promise.all([
    supabase.from("marcas").select("id, nome").eq("ativa", true).order("prioridade"),
    supabase.from("inventario_contagens").select("produto_id, marca_id, quantidade").eq("inventario_id", id),
    supabase.rpc("diferencas_inventario", { inv: id }),
  ]);

  // Produtos a mostrar: os da categoria (se houver) + os já contados + os adicionados agora.
  const contadosIds = [...new Set((contagens ?? []).map((c) => c.produto_id))];
  const extrasCodigos = (sp.contar ?? "").split(",").filter(Boolean);
  const consulta = supabase.from("estoque_produtos").select("id, codigo, descricao, unidade, por_marca").eq("ativo", true);
  const filtros: string[] = [];
  if (inv.categoria_id) filtros.push(`categoria_id.eq.${inv.categoria_id}`);
  if (contadosIds.length) filtros.push(`id.in.(${contadosIds.join(",")})`);
  if (extrasCodigos.length) filtros.push(`codigo.in.(${extrasCodigos.map((c) => `"${c.replace(/"/g, "")}"`).join(",")})`);
  const { data: prods } = filtros.length ? await consulta.or(filtros.join(",")).order("descricao") : { data: [] };

  const produtos: ProdutoContagem[] = (prods ?? []).map((p) => ({
    id: p.id!,
    codigo: p.codigo!,
    descricao: p.descricao!,
    unidade: p.unidade!,
    porMarca: (p.por_marca ?? {}) as Record<string, number>,
    contado: Object.fromEntries((contagens ?? []).filter((c) => c.produto_id === p.id).map((c) => [c.marca_id, Number(c.quantidade)])),
  }));
  const diferencas = (difs ?? []).filter((d) => Number(d.diferenca) !== 0);

  return (
    <>
      <Titulo voltar="/estoque/inventario">
        #{inv.id} · {inv.titulo}
      </Titulo>
      <p className="mb-4 text-sm text-texto-suave">
        {inv.categorias?.nome ?? "Produtos avulsos"} · criado em {dataHora(inv.criado_em)}
        {inv.finalizado_em ? ` · ${inv.status.toLowerCase()} em ${dataHora(inv.finalizado_em)}` : ""}
      </p>

      {sp.ok ? (
        <div className="mb-4">
          <Aviso tipo="ok">Inventário finalizado. Os ajustes já estão no estoque.</Aviso>
        </div>
      ) : null}
      {!aberto && !sp.ok ? (
        <div className="mb-4">
          <Aviso>Este inventário está {inv.status.toLowerCase()}. As contagens não podem mais ser alteradas.</Aviso>
        </div>
      ) : null}

      {editavel ? (
        <div className="mb-4">
          <AdicionarProduto inventarioId={id} jaNaLista={extrasCodigos} />
        </div>
      ) : null}

      <div className="mb-6 space-y-3">
        {produtos.length ? (
          produtos.map((p) => <ContagemProduto key={p.id} inventarioId={id} produto={p} marcas={marcas ?? []} editavel={editavel} />)
        ) : (
          <p className="rounded-[10px] border border-dashed border-borda p-6 text-center text-sm text-texto-suave">
            Busque acima o primeiro produto que vai contar.
          </p>
        )}
      </div>

      <h2 className="mb-3 text-[17px] font-semibold">Diferenças ({diferencas.length})</h2>
      <Cartao className="mb-4 divide-y divide-borda">
        {diferencas.length ? (
          diferencas.map((d) => (
            <div key={`${d.produto_id}-${d.marca_id}`} className="flex items-center gap-3 px-4 py-2.5 text-sm">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{d.descricao}</p>
                <p className="num text-xs text-texto-suave">
                  {d.marca} · sistema {qtd(d.sistema)} → contado {qtd(d.contado)}
                </p>
              </div>
              <span className={`num font-semibold ${Number(d.diferenca) < 0 ? "text-perigo" : "text-ok"}`}>
                {Number(d.diferenca) > 0 ? "+" : ""}
                {qtd(d.diferenca)}
              </span>
            </div>
          ))
        ) : (
          <p className="px-4 py-4 text-center text-sm text-texto-suave">
            {(difs ?? []).length ? "Tudo o que foi contado bate com o sistema." : "Nenhuma contagem salva ainda."}
          </p>
        )}
      </Cartao>

      {editavel && (difs ?? []).length ? (
        <Cartao className="mb-2 p-4">
          <Finalizar inventarioId={id} ajustes={diferencas.length} />
        </Cartao>
      ) : null}
      {editavel ? <Cancelar inventarioId={id} /> : null}
    </>
  );
}
