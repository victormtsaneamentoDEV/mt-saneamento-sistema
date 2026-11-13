import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Cartao, Titulo } from "@/components/ui";
import { qtd } from "@/lib/formato";
import { lancaEstoque } from "@/lib/papeis";
import { ehTipoLancamento } from "@/lib/quantidade";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { EscolherProduto } from "./escolher";
import { FormLancamento } from "./form";

export const metadata: Metadata = { title: "Lançar" };
export const dynamic = "force-dynamic";

export default async function Lancar({ searchParams }: { searchParams: Promise<{ codigo?: string; tipo?: string; marca?: string }> }) {
  const sp = await searchParams;
  const s = await exigirSessaoAtiva();
  if (!lancaEstoque(s.papel)) redirect("/estoque");
  const tipo = ehTipoLancamento(sp.tipo) ? sp.tipo : "SAIDA";

  if (!sp.codigo) {
    return (
      <>
        <Titulo voltar="/estoque">Lançar no estoque</Titulo>
        <p className="mb-3 text-sm text-texto-suave">Qual produto?</p>
        <EscolherProduto tipo={tipo} />
      </>
    );
  }

  const supabase = await clienteServidor();
  const [{ data: p }, { data: marcas }] = await Promise.all([
    supabase.from("estoque_produtos").select("id, codigo, descricao, unidade, saldo, por_marca").eq("codigo", sp.codigo).maybeSingle(),
    supabase.from("marcas").select("id, nome").eq("ativa", true).order("prioridade"),
  ]);
  if (!p?.id) notFound();

  return (
    <>
      <Titulo voltar={`/estoque/${encodeURIComponent(p.codigo!)}`}>Lançar no estoque</Titulo>
      <Cartao className="mb-5 p-4">
        <p className="text-xs text-texto-suave">{p.codigo}</p>
        <p className="font-semibold leading-snug">{p.descricao}</p>
        <p className="num mt-1 text-sm text-texto-suave">
          Saldo atual: <strong className="text-texto">{qtd(p.saldo)}</strong> {p.unidade}
        </p>
      </Cartao>
      <FormLancamento
        produto={{
          id: p.id,
          codigo: p.codigo!,
          descricao: p.descricao!,
          unidade: p.unidade!,
          saldo: Number(p.saldo ?? 0),
          porMarca: (p.por_marca ?? {}) as Record<string, number>,
        }}
        marcas={marcas ?? []}
        tipoInicial={tipo}
        marcaInicial={(marcas ?? []).find((m) => m.id === Number(sp.marca))?.id ?? null}
      />
    </>
  );
}
