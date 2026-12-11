import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Factory, Plus } from "lucide-react";
import { Painel, Titulo } from "@/components/ui";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Fornecedores" };
export const dynamic = "force-dynamic";

/** Fornecedores (Victor, 11/12/2026): contato e o que cada um trabalha. Busca por nome, material, marca ou cidade. */
export default async function Fornecedores({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const s = await exigirSessaoAtiva();
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const supabase = await clienteServidor();
  let consulta = supabase
    .from("fornecedores")
    .select("id, nome, contato, celular, telefone, cidade, uf, materiais, marcas")
    .is("excluido_em", null)
    .order("nome")
    .limit(500);
  if (q) {
    const t = q.replace(/[%_,()]/g, " ");
    consulta = consulta.or(["nome", "materiais", "marcas", "cidade", "contato"].map((c) => `${c}.ilike.%${t}%`).join(","));
  }
  const { data } = await consulta;
  const lista = data ?? [];
  const cadastra = ["admin", "gerente", "vendas", "estoque"].includes(s.papel);
  return (
    <>
      <Titulo
        acao={
          cadastra ? (
            <Link href="/fornecedores/novo" className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-marca px-3.5 text-sm font-semibold text-sobre-marca hover:bg-marca-forte">
              <Plus className="size-4" aria-hidden /> Novo fornecedor
            </Link>
          ) : null
        }
        subtitulo="Contatos e o que cada fornecedor trabalha"
      >
        Fornecedores
      </Titulo>
      <form action="/fornecedores" className="mb-4 flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Buscar por nome, material, marca ou cidade"
          aria-label="Buscar fornecedor"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-borda bg-superficie px-3 text-sm"
        />
        <button className="min-h-11 rounded-lg bg-marca px-4 text-sm font-semibold text-sobre-marca hover:bg-marca-forte">Buscar</button>
      </form>
      <Painel titulo={q ? "Resultado da busca" : "Fornecedores cadastrados"} extra={`${lista.length} ${lista.length === 1 ? "fornecedor" : "fornecedores"}`}>
        <div className="divide-y divide-borda">
          {lista.map((f) => (
            <Link key={f.id} href={`/fornecedores/${f.id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-superficie-2 md:px-[18px]">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{f.nome}</p>
                {f.materiais ? <p className="line-clamp-2 text-xs">{f.materiais}</p> : null}
                <p className="truncate text-xs text-texto-suave">
                  {[f.marcas, [f.cidade, f.uf].filter(Boolean).join("/"), f.contato, f.celular || f.telefone].filter(Boolean).join(" · ")}
                </p>
              </div>
              <ChevronRight className="size-4 text-texto-suave" aria-hidden />
            </Link>
          ))}
          {!lista.length ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-texto-suave">
              <Factory className="size-8 text-marca" aria-hidden />
              {q ? "Nenhum fornecedor encontrado." : "Nenhum fornecedor cadastrado."}
              {cadastra ? (
                <Link href="/fornecedores/novo" className="font-medium text-marca">
                  Cadastrar fornecedor
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </Painel>
    </>
  );
}
