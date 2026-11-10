import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarCheck, ClipboardCheck, Layers, Plus, Tag } from "lucide-react";
import { LerEAbrir } from "@/components/ler-e-abrir";
import { BuscaEstoque } from "@/components/busca-estoque";
import { ListaEstoque, Paginacao } from "@/components/lista-estoque";
import { Titulo } from "@/components/ui";
import { buscarEstoque, lerFiltro, listarCategorias, NOME_FILTRO, type Filtro } from "@/lib/estoque";
import { lancaEstoque, veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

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
  // Reservado para pedidos (só dos produtos desta página).
  const ids = r.itens.map((i) => i.id).filter((x): x is string => Boolean(x));
  const { data: disp } = ids.length
    ? await (await clienteServidor()).from("disponibilidade").select("produto_id, reservado").in("produto_id", ids).gt("reservado", 0)
    : { data: [] };
  const reservados: Record<string, number> = {};
  for (const d of disp ?? []) reservados[d.produto_id!] = (reservados[d.produto_id!] ?? 0) + Number(d.reservado);
  const chips: Filtro[] = custo ? ["NEGATIVO", "REPOR", "ZERADO", "OK", "SEM_VALOR"] : ["NEGATIVO", "REPOR", "ZERADO", "OK"];

  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as Array<[string, string]>);
    q.set("p", String(p));
    return `/estoque?${q}`;
  };

  return (
    <>
      <Titulo
        acao={
          <div className="flex gap-2">
            <LerEAbrir rotulo="" />
            {lancaEstoque(s.papel) ? (
              <Link
                href="/estoque/lancar"
                className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-marca px-3 text-sm font-semibold text-sobre-marca"
              >
                <Plus className="size-4" aria-hidden /> Lançar
              </Link>
            ) : null}
          </div>
        }
      >
        Estoque
      </Titulo>
      <nav aria-label="Atalhos do estoque" className="mb-4 grid grid-cols-4 gap-2">
        {[
          ...(lancaEstoque(s.papel) ? [{ href: "/estoque/lote", rotulo: "Em lote", icone: Layers }] : []),
          { href: "/estoque/dia", rotulo: "Conferência do dia", icone: CalendarCheck },
          { href: "/estoque/inventario", rotulo: "Inventário", icone: ClipboardCheck },
          { href: "/estoque/etiquetas", rotulo: "Etiquetas", icone: Tag },
        ].map(({ href, rotulo, icone: Icone }) => (
          <Link
            key={href}
            href={href}
            className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border border-borda bg-superficie px-1 text-center text-xs font-medium hover:bg-superficie-2"
          >
            <Icone className="size-5 text-marca" aria-hidden />
            {rotulo}
          </Link>
        ))}
      </nav>
      <Suspense>
        <BuscaEstoque filtros={chips.map((f) => ({ valor: f, rotulo: NOME_FILTRO[f] }))} categorias={categorias} />
      </Suspense>
      <ListaEstoque itens={r.itens} veCusto={custo} reservados={reservados} />
      <Paginacao pagina={r.pagina} paginas={r.paginas} total={r.total} href={href} />
    </>
  );
}
