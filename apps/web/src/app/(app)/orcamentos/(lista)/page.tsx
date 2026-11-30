import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, Plus } from "lucide-react";
import { nomeRegistroOrcamento, numeroExibido } from "@mt-saneamento/regras";
import { Painel, Pilula, Titulo, cx } from "@/components/ui";
import { moeda } from "@/lib/formato";
import { COR_STATUS, NOME_STATUS } from "@/lib/orcamentos";
import { veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { BuscaOrcamentos } from "./busca";

export const metadata: Metadata = { title: "Orçamentos" };
export const dynamic = "force-dynamic";

export default async function Orcamentos({ searchParams }: { searchParams: Promise<{ q?: string; todos?: string; apagado?: string }> }) {
  const sp = await searchParams;
  const s = await exigirSessaoAtiva();
  if (!veCusto(s.papel)) redirect("/");
  const supabase = await clienteServidor();
  let q = supabase.from("orcamentos_resumo").select("*").eq("atual", true).order("criado_em", { ascending: false }).limit(60);
  if (!sp.todos) q = q.eq("vendedor_id", s.usuarioId);
  const termo = sp.q?.trim();
  if (termo) {
    const n = Number(termo.replace(/\./g, ""));
    q = Number.isInteger(n) && n > 0 ? q.eq("numero", n) : q.ilike("cliente_nome", `%${termo.replace(/[%_]/g, "")}%`);
  }
  const { data } = await q;
  const lista = data ?? [];
  const vende = s.papel !== "leitura";

  return (
    <>
      <Titulo
        acao={
          vende ? (
            <Link href="/orcamentos/novo" className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-marca px-3.5 text-sm font-semibold text-sobre-marca hover:bg-marca-forte">
              <Plus className="size-4" aria-hidden /> Novo
            </Link>
          ) : null
        }
        subtitulo="Propostas em aberto, enviadas e decididas"
      >
        Orçamentos
      </Titulo>
      {sp.apagado ? (
        <div className="mb-3 rounded-xl bg-ok-fundo px-3 py-2 text-sm text-ok" role="status">
          Orçamento apagado.
        </div>
      ) : null}
      <BuscaOrcamentos />
      <div className="mb-4 flex gap-2">
        {[
          { rotulo: "Meus", href: sp.q ? `/orcamentos?q=${encodeURIComponent(sp.q)}` : "/orcamentos", on: !sp.todos },
          { rotulo: "Todos", href: `/orcamentos?todos=1${sp.q ? `&q=${encodeURIComponent(sp.q)}` : ""}`, on: Boolean(sp.todos) },
        ].map((f) => (
          <Pilula key={f.rotulo} href={f.href} ativa={f.on}>
            {f.rotulo}
          </Pilula>
        ))}
      </div>
      <Painel
        titulo={sp.todos ? "Todos os orçamentos" : "Meus orçamentos"}
        extra={lista.length ? `${lista.length}${lista.length === 60 ? "+" : ""} ${lista.length === 1 ? "orçamento" : "orçamentos"}` : undefined}
      >
        <div className="divide-y divide-borda">
        {lista.length ? (
          lista.map((o) => (
            <Link key={o.id} href={`/orcamentos/${o.id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-superficie-2 md:px-[18px]">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {nomeRegistroOrcamento(o.cliente_nome || "SEM CLIENTE", new Date(`${o.emitido_em}T12:00:00Z`))}
                </p>
                <p className="text-xs text-texto-suave">
                  Nº {numeroExibido(o.numero!, o.numero_proposta)} · {o.vendedor_nome_perfil} · {o.qtd_itens} {o.qtd_itens === 1 ? "item" : "itens"}
                </p>
              </div>
              <div className="text-right">
                <p className="num text-sm font-semibold">{moeda(o.total)}</p>
                <span className={cx("rounded-full px-2 py-0.5 text-[11px] font-semibold", COR_STATUS[o.status!])}>{NOME_STATUS[o.status!]}</span>
              </div>
              <ChevronRight className="size-4 text-texto-suave" aria-hidden />
            </Link>
          ))
        ) : (
          <p className="px-4 py-8 text-center text-sm text-texto-suave">{termo ? "Nenhum orçamento encontrado." : "Nenhum orçamento ainda. Toque em “Novo”."}</p>
        )}
        </div>
      </Painel>
    </>
  );
}
