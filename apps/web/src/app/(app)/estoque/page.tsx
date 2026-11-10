import type { Metadata } from "next";
import { Suspense } from "react";
import { BuscaEstoque } from "@/components/busca-estoque";
import { ListaEstoque, Paginacao } from "@/components/lista-estoque";
import { Titulo } from "@/components/ui";
import { buscarEstoque, lerFiltro, listarCategorias, NOME_FILTRO, type Filtro } from "@/lib/estoque";
import { veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";

export const metadata: Metadata = { title: "Estoque" };
export const dynamic = "force-dynamic";

type Busca = { q?: string; filtro?: string; cat?: string; p?: string };

export default async function Estoque({ searchParams }: { searchParams: Promise<Busca> }) {
  const sp = await searchParams;
  const s = await exigirSessaoAtiva();
  const custo = veCusto(s.papel);
  const filtro = lerFiltro(sp.filtro);
  const categoria = sp.cat ? Number(sp.cat) || null : null;
  const [r, categorias] = await Promise.all([
    buscarEstoque({ termo: sp.q, filtro, categoria, pagina: Number(sp.p) || 1 }),
    listarCategorias(),
  ]);
  const chips: Filtro[] = custo ? ["NEGATIVO", "REPOR", "ZERADO", "OK", "SEM_VALOR"] : ["NEGATIVO", "REPOR", "ZERADO", "OK"];

  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as Array<[string, string]>);
    q.set("p", String(p));
    return `/estoque?${q}`;
  };

  return (
    <>
      <Titulo>Estoque</Titulo>
      <Suspense>
        <BuscaEstoque filtros={chips.map((f) => ({ valor: f, rotulo: NOME_FILTRO[f] }))} categorias={categorias} />
      </Suspense>
      <ListaEstoque itens={r.itens} veCusto={custo} />
      <Paginacao pagina={r.pagina} paginas={r.paginas} total={r.total} href={href} />
    </>
  );
}
