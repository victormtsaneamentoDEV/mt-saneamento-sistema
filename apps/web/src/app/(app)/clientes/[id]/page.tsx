import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Plus } from "lucide-react";
import { numeroExibido } from "@mt-saneamento/regras";
import { Aviso, Cartao, Painel, Titulo } from "@/components/ui";
import { moeda } from "@/lib/formato";
import { NOME_STATUS } from "@/lib/orcamentos";
import { NOME_ETAPA } from "@/lib/pedidos";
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
  const [{ data: orcs }, { data: peds }] = await Promise.all([
    veCusto(s.papel)
      ? supabase
          .from("orcamentos_resumo")
          .select("id, numero, numero_proposta, status, emitido_em, total, vendedor_nome_perfil")
          .eq("cliente_id", id)
          .eq("atual", true)
          .order("emitido_em", { ascending: false })
          .limit(200)
      : Promise.resolve({ data: [] as never[] }),
    // Pedidos do cliente (o RLS limita: vendedor vê só os seus).
    supabase.from("pedidos").select("id, numero, etapa, total, criado_em").eq("cliente_id", id).order("criado_em", { ascending: false }).limit(200),
  ]);
  const listaOrc = orcs ?? [];
  const listaPed = peds ?? [];
  const abertos = listaOrc.filter((o) => o.status === "RASCUNHO" || o.status === "ENVIADO");
  const comprou = listaPed.filter((x) => x.etapa !== "CANCELADO");
  const mostraValor = veCusto(s.papel) || s.papel === "financeiro";
  const ultimo = listaOrc[0]?.emitido_em ?? null;
  const numeros = [
    ...(veCusto(s.papel)
      ? [
          { rotulo: "Orçamentos", valor: String(listaOrc.length), detalhe: ultimo ? `último em ${ultimo.split("-").reverse().join("/")}` : "nenhum ainda" },
          { rotulo: "Em aberto", valor: moeda(abertos.reduce((a, o) => a + Number(o.total ?? 0), 0)), detalhe: `${abertos.length} ${abertos.length === 1 ? "orçamento" : "orçamentos"}` },
        ]
      : []),
    {
      rotulo: "Comprou",
      valor: mostraValor ? moeda(comprou.reduce((a, x) => a + Number(x.total ?? 0), 0)) : String(comprou.length),
      detalhe: `${comprou.length} ${comprou.length === 1 ? "pedido" : "pedidos"}`,
    },
  ];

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
      {/* Histórico do cliente (revisão de 30/11/2026): números, pedidos e orçamentos antes do cadastro. */}
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3">
        {numeros.map((n) => (
          <Cartao key={n.rotulo} className="grid gap-1 p-4 md:px-[18px]">
            <span className="text-[13px] text-texto-suave">{n.rotulo}</span>
            <span className="num truncate text-xl font-bold tracking-tight">{n.valor}</span>
            <span className="text-[13px] text-texto-suave">{n.detalhe}</span>
          </Cartao>
        ))}
      </div>
      {listaPed.length ? (
        <Painel titulo="Pedidos" extra={`${listaPed.length}`} className="mb-5">
          <div className="divide-y divide-borda">
            {listaPed.map((x) => (
              <Link key={x.id} href={`/pedidos/${x.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-superficie-2 md:px-[18px]">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    Pedido {x.numero}
                    {mostraValor ? <span className="num"> · {moeda(x.total)}</span> : null}
                  </p>
                  <p className="text-xs text-texto-suave">
                    {x.criado_em.slice(0, 10).split("-").reverse().join("/")} · {NOME_ETAPA[x.etapa]}
                  </p>
                </div>
                <ChevronRight className="size-4 text-texto-suave" aria-hidden />
              </Link>
            ))}
          </div>
        </Painel>
      ) : null}
      {listaOrc.length ? (
        <Painel titulo="Orçamentos" extra={`${listaOrc.length}`} className="mb-5">
          <div className="divide-y divide-borda">
            {listaOrc.slice(0, 30).map((o) => (
              <Link key={o.id} href={`/orcamentos/${o.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-superficie-2 md:px-[18px]">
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
          </div>
        </Painel>
      ) : null}
      <h2 className="mb-3 mt-8 text-[17px] font-semibold">Cadastro</h2>
      <FormCliente c={c} editavel={vendas} />
    </>
  );
}
