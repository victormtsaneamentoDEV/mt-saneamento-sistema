import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { ListaEstoque, Paginacao } from "@/components/lista-estoque";
import { Titulo, cx } from "@/components/ui";
import { buscarEstoque, lerFiltro, NOME_FILTRO, type Filtro } from "@/lib/estoque";
import { veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";

export const metadata: Metadata = { title: "Pendências" };
export const dynamic = "force-dynamic";

const EXPLICACAO: Partial<Record<Filtro, string>> = {
  SEM_VALOR: "Produtos sem custo cadastrado: não entram no valor do estoque nem podem ser orçados pelo custo.",
  REVISAO: "Produtos marcados para revisar na planilha antiga (descrição, DN ou saldo).",
  SEM_QUANTIDADE:
    "Produtos que nunca tiveram quantidade: ficam fora da lista do estoque até alguém lançar a quantidade ou uma entrada (Estoque → Lançar acha o item).",
  NEGATIVO: "Saldo negativo no total ou em alguma marca: confira as saídas ou lance um ajuste com motivo.",
};

export default async function Pendencias({ searchParams }: { searchParams: Promise<{ filtro?: string; p?: string }> }) {
  const sp = await searchParams;
  const s = await exigirSessaoAtiva();
  if (!["admin", "estoque"].includes(s.papel)) redirect("/mais");
  const custo = veCusto(s.papel);
  const abas: Filtro[] = custo ? ["SEM_VALOR", "REVISAO", "SEM_QUANTIDADE", "NEGATIVO"] : ["REVISAO", "SEM_QUANTIDADE", "NEGATIVO"];
  const pedido = lerFiltro(sp.filtro);
  const filtro = pedido && abas.includes(pedido) ? pedido : abas[0]!;
  const r = await buscarEstoque({ filtro, pagina: Number(sp.p) || 1 });

  return (
    <>
      <Titulo voltar="/mais">Pendências</Titulo>
      <div className="mb-3 flex gap-2 overflow-x-auto">
        {abas.map((a) => (
          <Link
            key={a}
            href={`/mais/pendencias?filtro=${a}`}
            replace
            aria-current={a === filtro ? "true" : undefined}
            className={cx(
              "shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium",
              a === filtro ? "border-marca bg-marca text-sobre-marca" : "border-borda bg-superficie",
            )}
          >
            {NOME_FILTRO[a]}
          </Link>
        ))}
      </div>
      <p className="mb-3 text-sm text-texto-suave">{EXPLICACAO[filtro]}</p>
      <ListaEstoque itens={r.itens} veCusto={custo} />
      <Paginacao pagina={r.pagina} paginas={r.paginas} total={r.total} href={(p) => `/mais/pendencias?filtro=${filtro}&p=${p}`} />
    </>
  );
}
