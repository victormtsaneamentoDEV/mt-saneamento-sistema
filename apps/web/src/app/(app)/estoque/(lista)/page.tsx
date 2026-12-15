import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarCheck, ClipboardCheck, FileSpreadsheet, FileText, Layers, Plus, Truck } from "lucide-react";
import { BuscaEstoque } from "@/components/busca-estoque";
import { EsqueletoLista } from "@/components/esqueleto";
import { ListaEstoque, Paginacao, type MarcaFiltro } from "@/components/lista-estoque";
import { Titulo } from "@/components/ui";
import { buscarEstoque, lerFiltro, listarCategorias, listarMarcas, NOME_FILTRO, type Filtro } from "@/lib/estoque";
import { lancaEstoque, veCusto } from "@/lib/papeis";
import { podeEditarCadastro } from "../[codigo]/ajustar/acoes";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Estoque" };
export const dynamic = "force-dynamic";

type Busca = { q?: string; filtro?: string; cat?: string; marca?: string; p?: string };

function listaIds(v?: string): number[] {
  return [...new Set((v ?? "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0))];
}

export default async function Estoque({ searchParams }: { searchParams: Promise<Busca> }) {
  const sp = await searchParams;
  const s = await exigirSessaoAtiva();
  const custo = veCusto(s.papel);
  const filtro = lerFiltro(sp.filtro);
  // cat=1,2,3 e marca=1,2: várias categorias/marcas marcadas nas caixas de seleção.
  const categoriasIds = listaIds(sp.cat);
  const marcasIds = listaIds(sp.marca);
  const [categorias, marcas, edita] = await Promise.all([listarCategorias(), listarMarcas(), podeEditarCadastro(s.papel)]);
  // Com UMA marca escolhida, cada linha mostra o saldo dela e os atalhos de entrada/saída e custo.
  const marca = marcasIds.length === 1 ? (marcas.find((m) => m.id === marcasIds[0]) ?? null) : null;
  const chips: Filtro[] = custo ? ["NEGATIVO", "REPOR", "ZERADO", "OK", "SEM_VALOR"] : ["NEGATIVO", "REPOR", "ZERADO", "OK"];

  return (
    <>
      <Titulo
        acao={
          <div className="flex gap-2">
            {lancaEstoque(s.papel) ? (
              <Link
                href="/estoque/lancar"
                className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-marca px-3.5 text-sm font-semibold text-sobre-marca hover:bg-marca-forte"
              >
                <Plus className="size-4" aria-hidden /> Lançar
              </Link>
            ) : null}
          </div>
        }
      >
        Estoque
      </Titulo>
      <nav aria-label="Atalhos do estoque" className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {[
          ...(lancaEstoque(s.papel) ? [{ href: "/estoque/lote", rotulo: "Em lote", icone: Layers }] : []),
          ...(lancaEstoque(s.papel) ? [{ href: "/estoque/importar", rotulo: "Importar planilha", icone: FileSpreadsheet }] : []),
          { href: "/estoque/compras", rotulo: "Compras", icone: Truck },
          { href: "/estoque/dia", rotulo: "Conferência do dia", icone: CalendarCheck },
          { href: "/estoque/inventario", rotulo: "Inventário", icone: ClipboardCheck },
          ...(["admin", "gerente", "estoque"].includes(s.papel) ? [{ href: "/estoque/notas", rotulo: "Notas de compra (NCM)", icone: FileText }] : []),
        ].map(({ href, rotulo, icone: Icone }) => (
          <Link
            key={href}
            href={href}
            className="cartao-sobe flex min-h-14 items-center gap-2.5 rounded-[10px] border border-borda bg-superficie px-3 text-sm font-semibold"
          >
            <Icone className="size-5 shrink-0 text-epoxi" aria-hidden />
            {rotulo}
          </Link>
        ))}
      </nav>
      <Suspense>
        <BuscaEstoque filtros={chips.map((f) => ({ valor: f, rotulo: NOME_FILTRO[f] }))} categorias={categorias} marcas={marcas} />
      </Suspense>
      {/*
        Só a lista espera os dados (com o esqueleto). Não usar loading.tsx aqui: com ele, trocar filtro/busca
        do estoque travava (a navegação era abortada e a URL não mudava).
      */}
      <Suspense key={JSON.stringify(sp)} fallback={<EsqueletoLista />}>
        <Lista
          sp={sp}
          filtro={filtro}
          categorias={categoriasIds}
          marcas={marcasIds}
          veCusto={custo}
          marca={marca ? { ...marca, lanca: lancaEstoque(s.papel), editaCusto: custo && edita } : null}
        />
      </Suspense>
    </>
  );
}

async function Lista({
  sp,
  filtro,
  categorias,
  marcas,
  veCusto: custo,
  marca,
}: {
  sp: Busca;
  filtro: Filtro | null;
  categorias: number[];
  marcas: number[];
  veCusto: boolean;
  marca: MarcaFiltro | null;
}) {
  const r = await buscarEstoque({ termo: sp.q, filtro, categorias, marcas, ocultarSemQuantidade: true, pagina: Number(sp.p) || 1 });
  // Reservado para pedidos (só dos produtos desta página).
  const ids = r.itens.map((i) => i.id).filter((x): x is string => Boolean(x));
  const supabase = await clienteServidor();
  const [{ data: disp }, { data: caminho }] = ids.length
    ? await Promise.all([
        supabase.from("disponibilidade").select("produto_id, reservado").in("produto_id", ids).gt("reservado", 0),
        supabase.from("compras_a_caminho").select("produto_id, a_caminho").in("produto_id", ids),
      ])
    : [{ data: [] }, { data: [] }];
  // Comprado e ainda não chegou: "(+100 pedido)" ao lado do saldo.
  const pedidos: Record<string, number> = {};
  for (const c of caminho ?? []) if (c.produto_id && Number(c.a_caminho) > 0) pedidos[c.produto_id] = Number(c.a_caminho);
  const reservados: Record<string, number> = {};
  for (const d of disp ?? []) reservados[d.produto_id!] = (reservados[d.produto_id!] ?? 0) + Number(d.reservado);
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as Array<[string, string]>);
    q.set("p", String(p));
    return `/estoque?${q}`;
  };
  return (
    <>
      <ListaEstoque itens={r.itens} veCusto={custo} reservados={reservados} pedidos={pedidos} marca={marca} />
      <Paginacao pagina={r.pagina} paginas={r.paginas} total={r.total} href={href} />
    </>
  );
}
