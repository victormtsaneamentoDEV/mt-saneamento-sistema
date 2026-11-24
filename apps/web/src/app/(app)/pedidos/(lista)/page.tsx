import type { Metadata } from "next";
import Link from "next/link";
import { Bell, ChevronRight } from "lucide-react";
import { Cartao, Titulo, cx } from "@/components/ui";
import { moeda } from "@/lib/formato";
import { COR_STATUS, NOME_STATUS } from "@/lib/orcamentos";
import { COR_ETAPA, ETAPAS, NOME_ETAPA, type Etapa } from "@/lib/pedidos";
import { veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { ResumoPedido } from "./resumo";

export const metadata: Metadata = { title: "Pedidos" };
export const dynamic = "force-dynamic";

const FILTROS = [
  { chave: "abertos", rotulo: "Em andamento" },
  { chave: "meus", rotulo: "Meus" },
  { chave: "encerrados", rotulo: "Entregues e cancelados" },
  // Orçamentos que não viraram venda (Victor, 24/11/2026: "coloca os perdidos e cancelados numa aba").
  { chave: "perdidos", rotulo: "Orçamentos perdidos/cancelados" },
] as const;

export default async function Pedidos({ searchParams }: { searchParams: Promise<{ f?: string; q?: string; ver?: string }> }) {
  const sp = await searchParams;
  const s = await exigirSessaoAtiva();
  // A aba de orçamentos perdidos só para quem vê orçamentos (vê custo).
  const filtros = FILTROS.filter((f) => f.chave !== "perdidos" || veCusto(s.papel));
  const filtro = filtros.some((f) => f.chave === sp.f) ? sp.f! : "abertos";
  const mostraValor = veCusto(s.papel) || s.papel === "financeiro";
  const supabase = await clienteServidor();
  if (filtro === "perdidos") return <OrcamentosPerdidos filtros={filtros} termo={sp.q?.trim()} avisos={s.avisos} />;

  let q = supabase
    .from("pedidos")
    .select("id, numero, cliente_nome, etapa, total, prazo_entrega, vendedor_id, atualizado_em")
    .order("atualizado_em", { ascending: false })
    .limit(200);
  if (filtro === "encerrados") q = q.in("etapa", ["ENTREGUE", "CANCELADO"]);
  else q = q.not("etapa", "in", "(ENTREGUE,CANCELADO)");
  if (filtro === "meus") q = q.eq("vendedor_id", s.usuarioId);
  const termo = sp.q?.trim();
  if (termo) {
    const n = Number(termo);
    q = Number.isInteger(n) && n > 0 ? q.eq("numero", n) : q.ilike("cliente_nome", `%${termo.replace(/[%_]/g, "")}%`);
  }
  const [{ data }, { data: vendedores }] = await Promise.all([q, supabase.rpc("nomes_usuarios")]);
  const avisos = s.avisos;
  const nomes = new Map((vendedores ?? []).map((v) => [v.id, v.nome.split(" ")[0]]));
  const lista = data ?? [];
  const colunas: Etapa[] = filtro === "encerrados" ? ["ENTREGUE", "CANCELADO"] : ETAPAS.filter((e) => e !== "ENTREGUE");
  const hoje = new Date().toISOString().slice(0, 10);
  const selecionado = lista.find((p) => String(p.id) === sp.ver)?.id ?? lista[0]?.id ?? null;

  return (
    <>
      <Titulo
        acao={
          <Link href="/pedidos/avisos" className="relative inline-flex size-10 items-center justify-center rounded-full hover:bg-superficie-2" aria-label={`Avisos${avisos ? ` (${avisos} novos)` : ""}`}>
            <Bell className="size-5" aria-hidden />
            {avisos ? <span className="absolute right-1 top-1 min-w-4 rounded-full bg-perigo px-1 text-center text-[10px] font-bold leading-4 text-white">{avisos}</span> : null}
          </Link>
        }
      >
        Pedidos
      </Titulo>
      <form className="mb-3" action="/pedidos">
        <input type="hidden" name="f" value={filtro} />
        <input
          type="search"
          name="q"
          defaultValue={termo}
          placeholder="Nº do pedido ou cliente"
          enterKeyHint="search"
          className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-3 text-base outline-none focus:border-marca focus:ring-2 focus:ring-marca/25"
        />
      </form>
      <div className="mb-4 flex flex-wrap gap-2">
        {filtros.map((f) => (
          <Link
            key={f.chave}
            href={`/pedidos?f=${f.chave}`}
            replace
            className={cx("rounded-full border px-3 py-1.5 text-sm font-medium", filtro === f.chave ? "border-marca bg-marca text-sobre-marca" : "border-borda bg-superficie")}
          >
            {f.rotulo}
          </Link>
        ))}
      </div>

      {lista.length === 0 ? (
        <Cartao className="px-4 py-8 text-center text-sm text-texto-suave">
          {termo ? "Nenhum pedido encontrado." : "Nenhum pedido aqui. O pedido nasce quando um orçamento é marcado como “Aprovado (vendeu)”."}
        </Cartao>
      ) : (
        <div className="space-y-5 md:hidden">
          {colunas.map((etapa) => {
            const doGrupo = lista.filter((p) => p.etapa === etapa);
            return (
              <section key={etapa} className="md:w-64 md:shrink-0" aria-label={NOME_ETAPA[etapa]}>
                <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                  <span className={cx("rounded-full px-2 py-0.5 text-xs", COR_ETAPA[etapa])}>{NOME_ETAPA[etapa]}</span>
                  <span className="text-texto-suave">{doGrupo.length}</span>
                </h2>
                <Cartao className="divide-y divide-borda">
                  {doGrupo.length ? (
                    doGrupo.map((p) => {
                      const atrasado = p.prazo_entrega && p.prazo_entrega < hoje && !["ENTREGUE", "CANCELADO"].includes(p.etapa);
                      return (
                        <Link key={p.id} href={`/pedidos/${p.id}`} className="flex items-center gap-2 px-3 py-2.5 hover:bg-superficie-2">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{p.cliente_nome || "Sem cliente"}</p>
                            <p className="text-xs text-texto-suave">
                              Nº {p.numero} · {nomes.get(p.vendedor_id) ?? "—"}
                              {mostraValor ? ` · ${moeda(p.total)}` : ""}
                            </p>
                            {p.prazo_entrega ? (
                              <p className={cx("text-xs", atrasado ? "font-semibold text-perigo" : "text-texto-suave")}>
                                Entrega {p.prazo_entrega.split("-").reverse().join("/")}
                                {atrasado ? " · atrasado" : ""}
                              </p>
                            ) : null}
                          </div>
                          <ChevronRight className="size-4 shrink-0 text-texto-suave" aria-hidden />
                        </Link>
                      );
                    })
                  ) : (
                    <p className="px-3 py-3 text-xs text-texto-suave">Nenhum.</p>
                  )}
                </Cartao>
              </section>
            );
          })}
        </div>
      )}
      {lista.length ? (
        <div className="hidden gap-4 md:flex md:items-start">
          <div className="min-w-0 flex-[3] overflow-x-auto rounded-2xl border border-borda bg-superficie">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="text-left text-xs text-texto-suave">
                  <th className="px-4 py-3 font-semibold">Nº</th>
                  <th className="px-2 py-3 font-semibold">Cliente</th>
                  <th className="px-2 py-3 font-semibold">Etapa</th>
                  <th className="px-2 py-3 font-semibold">Entrega</th>
                  {mostraValor ? <th className="px-4 py-3 text-right font-semibold">Total</th> : null}
                </tr>
              </thead>
              <tbody>
                {lista.map((p) => {
                  const atrasado = p.prazo_entrega && p.prazo_entrega < hoje && !["ENVIADO", "ENTREGUE", "CANCELADO"].includes(p.etapa);
                  const sel = p.id === selecionado;
                  const q = new URLSearchParams({ f: filtro, ...(termo ? { q: termo } : {}), ver: String(p.id) });
                  return (
                    <tr key={p.id} className={cx("border-t border-borda", sel ? "bg-marca-suave/60" : "hover:bg-superficie-2")}>
                      <td className={cx("num px-4 py-3 font-bold", sel && "shadow-[inset_3px_0_0_var(--marca)]")}>
                        <Link href={`/pedidos?${q}`} replace scroll={false}>
                          {p.numero}
                        </Link>
                      </td>
                      <td className="px-2 py-3">
                        <Link href={`/pedidos?${q}`} replace scroll={false} className="block font-semibold hover:text-marca">
                          {p.cliente_nome || "Sem cliente"}
                        </Link>
                        <span className="text-xs text-texto-suave">{nomes.get(p.vendedor_id) ?? "—"}</span>
                      </td>
                      <td className="px-2 py-3">
                        <span className={cx("rounded-full px-2 py-0.5 text-xs font-semibold", COR_ETAPA[p.etapa])}>{NOME_ETAPA[p.etapa]}</span>
                      </td>
                      <td className={cx("num px-2 py-3", atrasado ? "font-semibold text-perigo" : "text-texto-suave")}>
                        {p.prazo_entrega ? p.prazo_entrega.split("-").reverse().slice(0, 2).join("/") : "—"}
                        {atrasado ? " · atrasado" : ""}
                      </td>
                      {mostraValor ? <td className="num px-4 py-3 text-right font-semibold">{moeda(p.total)}</td> : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="min-w-0 flex-[2]">{selecionado ? <ResumoPedido id={selecionado} papel={s.papel} mostraValor={mostraValor} /> : null}</div>
        </div>
      ) : null}
    </>
  );
}

/** Aba "Orçamentos perdidos/cancelados": orçamentos (versão atual) que não viraram pedido. Abre o orçamento. */
async function OrcamentosPerdidos({
  filtros,
  termo,
  avisos,
}: {
  filtros: ReadonlyArray<{ chave: string; rotulo: string }>;
  termo?: string;
  avisos: number;
}) {
  const supabase = await clienteServidor();
  let q = supabase
    .from("orcamentos_resumo")
    .select("id, numero, numero_proposta, versao, cliente_nome, contato, status, total, vendedor_nome_perfil, atualizado_em")
    .eq("atual", true)
    .in("status", ["PERDIDO", "CANCELADO"])
    .order("atualizado_em", { ascending: false })
    .limit(200);
  if (termo) {
    const n = Number(termo.replace(/\./g, ""));
    q = Number.isInteger(n) && n > 0 ? q.eq("numero", n) : q.ilike("cliente_nome", `%${termo.replace(/[%_]/g, "")}%`);
  }
  const { data } = await q;
  const lista = data ?? [];
  return (
    <>
      <Titulo
        acao={
          <Link href="/pedidos/avisos" className="relative inline-flex size-10 items-center justify-center rounded-full hover:bg-superficie-2" aria-label={`Avisos${avisos ? ` (${avisos} novos)` : ""}`}>
            <Bell className="size-5" aria-hidden />
            {avisos ? <span className="absolute right-1 top-1 min-w-4 rounded-full bg-perigo px-1 text-center text-[10px] font-bold leading-4 text-white">{avisos}</span> : null}
          </Link>
        }
      >
        Pedidos
      </Titulo>
      <form className="mb-3" action="/pedidos">
        <input type="hidden" name="f" value="perdidos" />
        <input
          type="search"
          name="q"
          defaultValue={termo}
          placeholder="Nº do orçamento ou cliente"
          enterKeyHint="search"
          className="min-h-11 w-full rounded-xl border border-borda bg-superficie px-3 text-base outline-none focus:border-marca focus:ring-2 focus:ring-marca/25"
        />
      </form>
      <div className="mb-4 flex flex-wrap gap-2">
        {filtros.map((f) => (
          <Link
            key={f.chave}
            href={`/pedidos?f=${f.chave}`}
            replace
            className={cx("rounded-full border px-3 py-1.5 text-sm font-medium", f.chave === "perdidos" ? "border-marca bg-marca text-sobre-marca" : "border-borda bg-superficie")}
          >
            {f.rotulo}
          </Link>
        ))}
      </div>
      <p className="mb-3 text-sm text-texto-suave">Orçamentos marcados como perdidos (o cliente não fechou) ou cancelados. Não viraram pedido; toque para abrir o orçamento.</p>
      {lista.length === 0 ? (
        <Cartao className="px-4 py-8 text-center text-sm text-texto-suave">{termo ? "Nenhum orçamento encontrado." : "Nenhum orçamento perdido ou cancelado."}</Cartao>
      ) : (
        <Cartao className="divide-y divide-borda">
          {lista.map((o) => (
            <Link key={o.id} href={`/orcamentos/${o.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-superficie-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{o.cliente_nome || "Sem cliente"}</p>
                <p className="text-xs text-texto-suave">
                  Orçamento nº {o.numero_proposta || o.numero}
                  {o.contato ? ` · ${o.contato}` : ""} · {(o.vendedor_nome_perfil ?? "—").split(" ")[0]}
                  {o.atualizado_em ? ` · ${o.atualizado_em.slice(0, 10).split("-").reverse().join("/")}` : ""}
                </p>
              </div>
              <span className="num shrink-0 text-sm font-semibold">{moeda(o.total)}</span>
              {o.status ? <span className={cx("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold", COR_STATUS[o.status])}>{NOME_STATUS[o.status]}</span> : null}
              <ChevronRight className="size-4 shrink-0 text-texto-suave" aria-hidden />
            </Link>
          ))}
        </Cartao>
      )}
    </>
  );
}
