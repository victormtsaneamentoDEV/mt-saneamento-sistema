import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, Plus, Target } from "lucide-react";
import { Painel, Pilula, Titulo, cx } from "@/components/ui";
import { SITUACOES, TIPOS, dataCurta as dataBr, ehSituacao, ehTipo } from "@/lib/prospeccao";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Prospecção" };
export const dynamic = "force-dynamic";

/** Hoje em Cuiabá (AAAA-MM-DD). */
function hoje(): string {
  return new Date(Date.now() - 4 * 3_600_000).toISOString().slice(0, 10);
}

export default async function Prospeccao({ searchParams }: { searchParams: Promise<{ q?: string; tipo?: string; sit?: string; uf?: string }> }) {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas"].includes(s.papel)) redirect("/");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const tipo = sp.tipo && ehTipo(sp.tipo) ? sp.tipo : "";
  const sit = sp.sit && (ehSituacao(sp.sit) || sp.sit === "atrasadas") ? sp.sit : "";
  const uf = (sp.uf ?? "").toUpperCase().slice(0, 2);
  const h = hoje();

  const supabase = await clienteServidor();
  let consulta = supabase
    .from("prospeccao")
    .select("id, nome, tipo, uf, cidade, prioridade, situacao, proxima_acao, proxima_data")
    .order("prioridade")
    .order("proxima_data", { ascending: true, nullsFirst: false })
    .order("nome")
    .limit(500);
  if (q) {
    const t = q.replace(/[%,()]/g, " ");
    consulta = consulta.or(`nome.ilike.%${t}%,cidade.ilike.%${t}%,produtos.ilike.%${t}%`);
  }
  if (tipo) consulta = consulta.eq("tipo", tipo);
  if (uf) consulta = consulta.eq("uf", uf);
  if (sit === "atrasadas") consulta = consulta.lte("proxima_data", h).not("situacao", "eq", "SEM_INTERESSE");
  else if (sit) consulta = consulta.eq("situacao", sit);
  const { data } = await consulta;
  const lista = data ?? [];
  const { data: todos } = await supabase.from("prospeccao").select("uf, situacao, proxima_data");
  const ufs = [...new Set((todos ?? []).map((l) => l.uf).filter(Boolean) as string[])].sort();
  const atrasadas = (todos ?? []).filter((l) => l.proxima_data && l.proxima_data <= h && l.situacao !== "SEM_INTERESSE").length;

  const url = (mud: Record<string, string>) => {
    const p = new URLSearchParams({ ...(q ? { q } : {}), ...(tipo ? { tipo } : {}), ...(sit ? { sit } : {}), ...(uf ? { uf } : {}), ...mud });
    for (const [k, v] of [...p.entries()]) if (!v) p.delete(k);
    const t = p.toString();
    return `/prospeccao${t ? `?${t}` : ""}`;
  };

  return (
    <>
      <Titulo
        voltar="/mais"
        acao={
          <Link href="/prospeccao/novo" className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-marca px-3.5 text-sm font-semibold text-sobre-marca hover:bg-marca-forte">
            <Plus className="size-4" aria-hidden /> Novo
          </Link>
        }
        subtitulo="Companhias de saneamento, SAAEs, concessionárias e construtoras: cadastro de fornecedor, contatos e próxima ação"
      >
        Prospecção
      </Titulo>

      <div className="mb-3 flex flex-wrap gap-2">
        <Pilula href={url({ sit: "" })} ativa={!sit}>
          Todos
        </Pilula>
        <Pilula href={url({ sit: "atrasadas" })} ativa={sit === "atrasadas"}>
          Ação para hoje/atrasada{atrasadas ? ` (${atrasadas})` : ""}
        </Pilula>
        {Object.entries(SITUACOES).map(([k, r]) => (
          <Pilula key={k} href={url({ sit: k })} ativa={sit === k}>
            {r}
          </Pilula>
        ))}
      </div>

      <form className="mb-4 flex flex-wrap gap-2" action="/prospeccao">
        {sit ? <input type="hidden" name="sit" value={sit} /> : null}
        <input name="q" defaultValue={q} placeholder="Buscar (nome, cidade, produto)" aria-label="Buscar" className="min-h-11 min-w-0 flex-1 rounded-xl border border-borda bg-superficie px-3 text-sm" />
        <select name="tipo" defaultValue={tipo} aria-label="Tipo" className="min-h-11 rounded-xl border border-borda bg-superficie px-2 text-sm">
          <option value="">Todos os tipos</option>
          {Object.entries(TIPOS).map(([k, r]) => (
            <option key={k} value={k}>
              {r}
            </option>
          ))}
        </select>
        <select name="uf" defaultValue={uf} aria-label="Estado" className="min-h-11 rounded-xl border border-borda bg-superficie px-2 text-sm">
          <option value="">Todos os estados</option>
          {ufs.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
        <button className="min-h-11 rounded-xl bg-marca px-4 text-sm font-semibold text-sobre-marca">Filtrar</button>
      </form>

      <Painel titulo="Carteira" extra={`${lista.length} ${lista.length === 1 ? "órgão/empresa" : "órgãos/empresas"}`}>
        <div className="divide-y divide-borda">
          {lista.map((p) => {
            const vencida = !!p.proxima_data && p.proxima_data <= h && p.situacao !== "SEM_INTERESSE";
            return (
              <Link key={p.id} href={`/prospeccao/${p.id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-superficie-2 md:px-[18px]">
                <span
                  className={cx(
                    "inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    p.prioridade === "A" ? "bg-marca text-sobre-marca" : "bg-superficie-2 text-texto-suave",
                  )}
                  title={`Prioridade ${p.prioridade}`}
                >
                  {p.prioridade}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{p.nome}</p>
                  <p className="truncate text-xs text-texto-suave">
                    {[[p.cidade, p.uf].filter(Boolean).join("/"), TIPOS[p.tipo as keyof typeof TIPOS], SITUACOES[p.situacao as keyof typeof SITUACOES]]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {p.proxima_acao || p.proxima_data ? (
                    <p className={cx("truncate text-xs", vencida ? "font-semibold text-perigo" : "text-texto-suave")}>
                      Próxima: {p.proxima_acao || "—"}
                      {p.proxima_data ? ` · ${dataBr(p.proxima_data)}` : ""}
                    </p>
                  ) : null}
                </div>
                <ChevronRight className="size-4 shrink-0 text-texto-suave" aria-hidden />
              </Link>
            );
          })}
          {!lista.length ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-texto-suave">
              <Target className="size-8 text-marca" aria-hidden />
              Nada encontrado.
            </div>
          ) : null}
        </div>
      </Painel>
    </>
  );
}
