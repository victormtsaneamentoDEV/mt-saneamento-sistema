import type { Metadata } from "next";
import Link from "next/link";
import { Bell, ChevronRight } from "lucide-react";
import { Cartao, Titulo, cx } from "@/components/ui";
import { moeda } from "@/lib/formato";
import { COR_ETAPA, ETAPAS, NOME_ETAPA, type Etapa } from "@/lib/pedidos";
import { veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Pedidos" };
export const dynamic = "force-dynamic";

const FILTROS = [
  { chave: "abertos", rotulo: "Em andamento" },
  { chave: "meus", rotulo: "Meus" },
  { chave: "encerrados", rotulo: "Entregues e cancelados" },
] as const;

export default async function Pedidos({ searchParams }: { searchParams: Promise<{ f?: string; q?: string }> }) {
  const sp = await searchParams;
  const filtro = FILTROS.some((f) => f.chave === sp.f) ? sp.f! : "abertos";
  const s = await exigirSessaoAtiva();
  const mostraValor = veCusto(s.papel) || s.papel === "financeiro";
  const supabase = await clienteServidor();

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
  const [{ data }, { data: vendedores }, { count: avisos }] = await Promise.all([
    q,
    supabase.from("perfis").select("id, nome"),
    supabase.from("notificacoes").select("id", { count: "exact", head: true }).eq("usuario_id", s.usuarioId).is("lida_em", null),
  ]);
  const nomes = new Map((vendedores ?? []).map((v) => [v.id, v.nome.split(" ")[0]]));
  const lista = data ?? [];
  const colunas: Etapa[] = filtro === "encerrados" ? ["ENTREGUE", "CANCELADO"] : ETAPAS.filter((e) => e !== "ENTREGUE");
  const hoje = new Date().toISOString().slice(0, 10);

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
        {FILTROS.map((f) => (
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
        <div className="space-y-5 md:flex md:gap-3 md:space-y-0 md:overflow-x-auto md:pb-2">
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
    </>
  );
}
