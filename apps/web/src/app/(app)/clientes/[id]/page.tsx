import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Plus } from "lucide-react";
import { numeroExibido } from "@mt-saneamento/regras";
import { Aviso, Cartao, Titulo } from "@/components/ui";
import { moeda } from "@/lib/formato";
import { NOME_STATUS } from "@/lib/orcamentos";
import { veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { orcamentoParaCliente } from "../acoes";
import { FormCliente } from "../form";

export const metadata: Metadata = { title: "Cliente" };
export const dynamic = "force-dynamic";

export default async function Cliente({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ novo?: string }> }) {
  const s = await exigirSessaoAtiva();
  const id = Number((await params).id);
  const novo = (await searchParams).novo === "1";
  const supabase = await clienteServidor();
  const { data: c } = await supabase.from("clientes").select("*").eq("id", id).is("excluido_em", null).maybeSingle();
  if (!c) notFound();
  const vendas = ["admin", "gerente", "vendas"].includes(s.papel);
  const { data: orcs } = veCusto(s.papel)
    ? await supabase
        .from("orcamentos_resumo")
        .select("id, numero, numero_proposta, status, emitido_em, total, vendedor_nome_perfil")
        .eq("cliente_id", id)
        .eq("atual", true)
        .order("emitido_em", { ascending: false })
        .limit(20)
    : { data: [] };

  return (
    <>
      <Titulo voltar="/clientes">{c.razao_social}</Titulo>
      {novo ? <Aviso tipo="ok">Cliente cadastrado.</Aviso> : null}
      {vendas ? (
        <form action={orcamentoParaCliente} className="mb-4 mt-3">
          <input type="hidden" name="cliente_id" value={c.id} />
          <button className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-marca px-3 text-sm font-semibold text-sobre-marca">
            <Plus className="size-4" aria-hidden /> Novo orçamento para este cliente
          </button>
        </form>
      ) : null}
      <FormCliente c={c} editavel={vendas} />
      {orcs?.length ? (
        <>
          <h2 className="mb-3 mt-8 text-[17px] font-semibold">Orçamentos</h2>
          <Cartao className="divide-y divide-borda">
            {orcs.map((o) => (
              <Link key={o.id} href={`/orcamentos/${o.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-superficie-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    Nº {numeroExibido(o.numero!, o.numero_proposta)} · <span className="num">{moeda(o.total)}</span>
                  </p>
                  <p className="text-xs text-texto-suave">
                    {o.emitido_em?.split("-").reverse().join("/")} · {NOME_STATUS[o.status!]} · {o.vendedor_nome_perfil}
                  </p>
                </div>
                <ChevronRight className="size-4 text-texto-suave" aria-hidden />
              </Link>
            ))}
          </Cartao>
        </>
      ) : null}
    </>
  );
}
