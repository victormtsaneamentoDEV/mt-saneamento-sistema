import type { Metadata } from "next";
import Link from "next/link";
import { Boxes, ClipboardList, Truck, Users } from "lucide-react";
import { formatarNumeroProposta } from "@mt-saneamento/regras";
import { Cartao, Titulo, cx } from "@/components/ui";
import { moeda, qtd } from "@/lib/formato";
import { COR_STATUS, NOME_STATUS } from "@/lib/orcamentos";
import { COR_ETAPA, NOME_ETAPA } from "@/lib/pedidos";
import { veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { CampoBusca } from "./campo";

export const metadata: Metadata = { title: "Buscar" };
export const dynamic = "force-dynamic";

const LIMITE = 8;

function Grupo({ titulo, icone: Icone, total, mais, children }: { titulo: string; icone: typeof Boxes; total: number; mais?: string; children: React.ReactNode }) {
  if (!total) return null;
  return (
    <section className="mt-5">
      <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-texto-suave">
        <Icone className="size-4" aria-hidden /> {titulo}
        {mais ? (
          <Link href={mais} className="ml-auto font-medium text-marca">
            Ver todos
          </Link>
        ) : null}
      </h2>
      <Cartao className="divide-y divide-borda">{children}</Cartao>
    </section>
  );
}

const linha = "flex items-center gap-3 px-4 py-2.5 hover:bg-superficie-2";

export default async function Busca({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const termo = ((await searchParams).q ?? "").trim().slice(0, 80);
  const s = await exigirSessaoAtiva();
  const custo = veCusto(s.papel);
  const supabase = await clienteServidor();
  const numero = /^\d{1,9}$/.test(termo.replace(/\./g, "")) ? Number(termo.replace(/\./g, "")) : null;
  const like = `%${termo.replace(/[%_,()]/g, " ")}%`;

  const vazio = { data: [] as never[] };
  const [produtos, orcamentos, pedidos, clientes] =
    termo.length < 2 && numero === null
      ? [vazio, vazio, vazio, vazio]
      : await Promise.all([
          supabase.rpc("buscar_estoque", { termo }).limit(LIMITE + 1),
          custo
            ? (numero !== null
                ? supabase.from("orcamentos_resumo").select("id, numero, versao, cliente_nome, status, total, vendedor_nome_perfil").eq("atual", true).eq("numero", numero)
                : supabase.from("orcamentos_resumo").select("id, numero, versao, cliente_nome, status, total, vendedor_nome_perfil").eq("atual", true).ilike("cliente_nome", like)
              )
                .order("criado_em", { ascending: false })
                .limit(LIMITE + 1)
            : Promise.resolve(vazio),
          (numero !== null
            ? supabase.from("pedidos").select("id, numero, cliente_nome, etapa, total").eq("numero", numero)
            : supabase.from("pedidos").select("id, numero, cliente_nome, etapa, total").ilike("cliente_nome", like)
          )
            .order("criado_em", { ascending: false })
            .limit(LIMITE + 1),
          termo.length >= 2 ? supabase.rpc("buscar_clientes", { termo }).limit(LIMITE + 1) : Promise.resolve(vazio),
        ]);
  const P = produtos.data ?? [];
  const O = orcamentos.data ?? [];
  const D = pedidos.data ?? [];
  const C = clientes.data ?? [];
  const nada = termo && !P.length && !O.length && !D.length && !C.length;

  return (
    <>
      <Titulo>Buscar</Titulo>
      <CampoBusca inicial={termo} />
      {!termo ? <p className="mt-4 text-sm text-texto-suave">Produto (código ou descrição), número de orçamento ou pedido, ou nome do cliente.</p> : null}
      {nada ? <p className="mt-6 text-center text-sm text-texto-suave">Nada encontrado para “{termo}”.</p> : null}

      <Grupo titulo="Produtos" icone={Boxes} total={P.length} mais={P.length > LIMITE ? `/estoque?q=${encodeURIComponent(termo)}` : undefined}>
        {P.slice(0, LIMITE).map((p) => (
          <Link key={p.id} href={`/estoque/${encodeURIComponent(p.codigo!)}`} className={linha}>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{p.descricao}</p>
              <p className="text-xs text-texto-suave">{[p.codigo, p.categoria].filter(Boolean).join(" · ")}</p>
            </div>
            <span className="num text-sm font-semibold">
              {qtd(p.saldo)} {p.unidade}
            </span>
          </Link>
        ))}
      </Grupo>

      <Grupo titulo="Orçamentos" icone={ClipboardList} total={O.length} mais={O.length > LIMITE ? `/orcamentos?todos=1&q=${encodeURIComponent(termo)}` : undefined}>
        {O.slice(0, LIMITE).map((o) => (
          <Link key={o.id} href={`/orcamentos/${o.id}`} className={linha}>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{o.cliente_nome || "Sem cliente"}</p>
              <p className="text-xs text-texto-suave">
                Nº {formatarNumeroProposta(o.numero!)}
                {o.versao! > 1 ? ` · v${o.versao}` : ""} · {o.vendedor_nome_perfil}
              </p>
            </div>
            <div className="text-right">
              <p className="num text-sm font-semibold">{moeda(o.total)}</p>
              <span className={cx("rounded-full px-2 py-0.5 text-[11px] font-semibold", COR_STATUS[o.status!])}>{NOME_STATUS[o.status!]}</span>
            </div>
          </Link>
        ))}
      </Grupo>

      <Grupo titulo="Pedidos" icone={Truck} total={D.length} mais={D.length > LIMITE ? `/pedidos?f=abertos&q=${encodeURIComponent(termo)}` : undefined}>
        {D.slice(0, LIMITE).map((p) => (
          <Link key={p.id} href={`/pedidos/${p.id}`} className={linha}>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{p.cliente_nome || "Sem cliente"}</p>
              <p className="text-xs text-texto-suave">
                Pedido nº {p.numero}
                {custo || s.papel === "financeiro" ? ` · ${moeda(p.total)}` : ""}
              </p>
            </div>
            <span className={cx("rounded-full px-2 py-0.5 text-[11px] font-semibold", COR_ETAPA[p.etapa])}>{NOME_ETAPA[p.etapa]}</span>
          </Link>
        ))}
      </Grupo>

      <Grupo titulo="Clientes" icone={Users} total={C.length}>
        {C.slice(0, LIMITE).map((c) => (
          <Link key={c.id} href={custo ? `/orcamentos?todos=1&q=${encodeURIComponent(c.razao_social)}` : `/pedidos?f=abertos&q=${encodeURIComponent(c.razao_social)}`} className={linha}>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{c.razao_social}</p>
              <p className="text-xs text-texto-suave">{[c.fantasia, c.cidade && `${c.cidade}/${c.uf ?? ""}`, c.celular || c.telefone].filter(Boolean).join(" · ")}</p>
            </div>
          </Link>
        ))}
      </Grupo>
    </>
  );
}
