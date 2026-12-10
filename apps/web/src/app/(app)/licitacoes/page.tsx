import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ExternalLink, Gavel } from "lucide-react";
import Link from "next/link";
import { Abas, Cartao, Titulo, cx } from "@/components/ui";
import { ANDAMENTOS } from "@/lib/documentos";
import { dataHora, moeda, qtd } from "@/lib/formato";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { marcarLicitacao } from "./acoes";

export const metadata: Metadata = { title: "Licitações" };
export const dynamic = "force-dynamic";

const ABAS = [
  { chave: "novas", rotulo: "Novas" },
  { chave: "interesse", rotulo: "Tenho interesse" },
  { chave: "descartadas", rotulo: "Descartadas" },
  { chave: "encerradas", rotulo: "Encerradas" },
] as const;
type Aba = (typeof ABAS)[number]["chave"];

interface ItemBateu {
  numero?: number;
  descricao?: string;
  quantidade?: number;
  unidade?: string;
}

/** "encerra hoje", "encerra em 3 dias" — o prazo é o que mais importa para decidir. */
function prazo(iso: string | null): { texto: string; urgente: boolean } {
  if (!iso) return { texto: "sem data de encerramento", urgente: false };
  const dias = Math.floor((new Date(iso).getTime() - Date.now()) / 86_400_000);
  if (dias < 0) return { texto: `encerrou ${dataHora(iso)}`, urgente: false };
  if (dias === 0) return { texto: `encerra hoje, ${dataHora(iso).slice(-5)}`, urgente: true };
  return { texto: `encerra em ${dias} ${dias === 1 ? "dia" : "dias"} (${dataHora(iso)})`, urgente: dias <= 3 };
}

export default async function Licitacoes({ searchParams }: { searchParams: Promise<{ aba?: string; uf?: string; q?: string }> }) {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas"].includes(s.papel)) redirect("/");
  const sp = await searchParams;
  const aba: Aba = (ABAS.find((a) => a.chave === sp.aba)?.chave ?? "novas") as Aba;
  const uf = (sp.uf ?? "").toUpperCase().slice(0, 2);
  const q = (sp.q ?? "").trim().slice(0, 80);
  const agora = new Date().toISOString();

  const supabase = await clienteServidor();
  let consulta = supabase
    .from("licitacoes")
    .select("id, cnpj, ano, sequencial, orgao, unidade, municipio, uf, modalidade, objeto, valor_estimado, encerramento, publicado_em, link_origem, motivo, palavras, itens, total_itens, status, srp, andamento, checklist")
    .limit(200);
  if (aba === "encerradas") consulta = consulta.lt("encerramento", agora).order("encerramento", { ascending: false });
  else {
    consulta = consulta
      .eq("status", aba === "novas" ? "NOVA" : aba === "interesse" ? "INTERESSE" : "DESCARTADA")
      .or(`encerramento.is.null,encerramento.gte.${agora}`)
      .order("encerramento", { ascending: true, nullsFirst: false });
  }
  if (uf) consulta = consulta.eq("uf", uf);
  if (q) consulta = consulta.or(`objeto.ilike.%${q.replace(/[%,()]/g, " ")}%,municipio.ilike.%${q.replace(/[%,()]/g, " ")}%,orgao.ilike.%${q.replace(/[%,()]/g, " ")}%`);
  const { data } = await consulta;
  const lista = data ?? [];

  const { data: ufsLinhas } = await supabase.from("licitacoes").select("uf").or(`encerramento.is.null,encerramento.gte.${agora}`);
  const ufs = [...new Set((ufsLinhas ?? []).map((l) => l.uf).filter(Boolean) as string[])].sort();

  const url = (mud: Record<string, string>) => {
    const p = new URLSearchParams({ aba, ...(uf ? { uf } : {}), ...(q ? { q } : {}), ...mud });
    for (const [k, v] of [...p.entries()]) if (!v) p.delete(k);
    return `/licitacoes?${p.toString()}`;
  };

  return (
    <>
      <Titulo
        voltar="/mais"
        subtitulo="Editais do PNCP com tubos de ferro fundido dúctil (ponta e bolsa ou flangeados), conexões e válvulas, DN 80 a 700. A busca roda sozinha duas vezes por dia; quando chega edital novo, aparece um aviso."
      >
        Licitações
      </Titulo>

      <Abas rotulo="Situação" itens={ABAS.map((a) => ({ href: url({ aba: a.chave }), rotulo: a.rotulo, ativa: a.chave === aba }))} />

      <form className="mb-4 flex flex-wrap gap-2" action="/licitacoes">
        <input type="hidden" name="aba" value={aba} />
        <input
          name="q"
          defaultValue={q}
          placeholder="Buscar (objeto, cidade, órgão)"
          aria-label="Buscar"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-borda bg-superficie px-3 text-sm"
        />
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

      <div className="space-y-3">
        {lista.map((l) => {
          const p = prazo(l.encerramento);
          const itens = (Array.isArray(l.itens) ? l.itens : []) as ItemBateu[];
          return (
            <Cartao key={l.id} className="p-4">
              <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="rounded-full bg-superficie-2 px-2 py-0.5 font-semibold">{l.uf}</span>
                <span className="text-texto-suave">{l.municipio}</span>
                <span className="text-texto-suave">· {l.modalidade}</span>
                {l.srp ? <span className="text-texto-suave">· registro de preços</span> : null}
              </div>
              <p className="text-sm font-semibold">{l.objeto}</p>
              <p className="mt-0.5 text-xs text-texto-suave">{l.unidade || l.orgao}</p>
              <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                <span className={cx("font-medium", p.urgente && "text-perigo")}>{p.texto}</span>
                <span className="text-texto-suave">
                  estimado: <span className="num">{Number(l.valor_estimado) > 0 ? moeda(l.valor_estimado) : "sigiloso / não informado"}</span>
                </span>
              </p>
              {itens.length ? (
                <div className="mt-2 rounded-xl bg-superficie-2 p-3">
                  <p className="mb-1 text-xs font-semibold text-texto-suave">
                    {itens.length} {itens.length === 1 ? "item que interessa" : "itens que interessam"}
                    {l.total_itens ? ` (de ${l.total_itens} do edital)` : ""}: {l.palavras.join(", ")}
                  </p>
                  <ul className="space-y-0.5 text-xs">
                    {itens.slice(0, 6).map((i, k) => (
                      <li key={k} className="flex gap-2">
                        <span className="num shrink-0 text-texto-suave">{i.quantidade !== undefined ? `${qtd(i.quantidade)} ${i.unidade ?? ""}` : ""}</span>
                        <span className="line-clamp-2">{i.descricao}</span>
                      </li>
                    ))}
                    {itens.length > 6 ? <li className="text-texto-suave">+ {itens.length - 6} itens</li> : null}
                  </ul>
                </div>
              ) : (
                <p className="mt-2 text-xs text-texto-suave">Achado pelo objeto: {l.palavras.join(", ")}</p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <a
                  href={`https://pncp.gov.br/app/editais/${l.cnpj}/${l.ano}/${l.sequencial}`}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-borda px-3 text-sm font-medium text-marca"
                >
                  Ver edital no PNCP <ExternalLink className="size-3.5" aria-hidden />
                </a>
                {l.link_origem ? (
                  <a href={l.link_origem} target="_blank" rel="noopener" className="inline-flex min-h-10 items-center gap-1 px-2 text-sm text-marca">
                    Sistema de origem <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                ) : null}
                <Link
                  href={`/licitacoes/${l.id}`}
                  className="inline-flex min-h-10 items-center rounded-xl border border-borda px-3 text-sm font-semibold"
                >
                  Acompanhar
                  {l.andamento ? ` · ${ANDAMENTOS[l.andamento as keyof typeof ANDAMENTOS] ?? ""}` : ""}
                  {Array.isArray(l.checklist) && l.checklist.length
                    ? ` · ${(l.checklist as Array<{ feito?: boolean }>).filter((c) => c.feito).length}/${l.checklist.length}`
                    : ""}
                </Link>
                <span className="flex-1" />
                {aba !== "encerradas"
                  ? (l.status === "NOVA"
                      ? [
                          ["INTERESSE", "Tenho interesse"],
                          ["DESCARTADA", "Descartar"],
                        ]
                      : [["NOVA", "Voltar para novas"]]
                    ).map(([st, rot]) => (
                      <form key={st} action={marcarLicitacao}>
                        <input type="hidden" name="id" value={l.id} />
                        <input type="hidden" name="status" value={st} />
                        <button
                          className={cx(
                            "min-h-10 rounded-xl px-3 text-sm font-semibold",
                            st === "INTERESSE" ? "bg-marca text-sobre-marca" : "border border-borda bg-superficie",
                          )}
                        >
                          {rot}
                        </button>
                      </form>
                    ))
                  : null}
              </div>
            </Cartao>
          );
        })}
        {!lista.length ? (
          <Cartao className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-texto-suave">
            <Gavel className="size-8 text-marca" aria-hidden />
            {aba === "novas" ? "Nenhuma licitação nova aberta. A próxima busca roda de manhã ou no começo da tarde." : "Nada por aqui."}
          </Cartao>
        ) : null}
      </div>
    </>
  );
}
