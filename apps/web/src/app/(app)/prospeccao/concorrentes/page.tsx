import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Swords } from "lucide-react";
import { Painel, Titulo } from "@/components/ui";
import { moeda } from "@/lib/formato";
import { dataCurta } from "@/lib/prospeccao";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Concorrentes e preços" };
export const dynamic = "force-dynamic";

/**
 * Quem ganhou os itens de ferro fundido dos editais que o robô achou (resultado publicado no PNCP) e por quanto
 * (Victor, 10/12/2026). Serve para saber o preço de mercado e com quem disputamos.
 */
export default async function Concorrentes({ searchParams }: { searchParams: Promise<{ q?: string; uf?: string }> }) {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas"].includes(s.papel)) redirect("/");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const uf = (sp.uf ?? "").toUpperCase().slice(0, 2);
  const supabase = await clienteServidor();
  let consulta = supabase
    .from("licitacao_resultados")
    .select("numero_controle, item, descricao, quantidade, unidade, valor_unitario, valor_estimado, fornecedor_cnpj, fornecedor, orgao, uf, data")
    .order("data", { ascending: false, nullsFirst: false })
    .limit(5000);
  if (q) {
    const t = q.replace(/[%,()]/g, " ");
    consulta = consulta.or(`descricao.ilike.%${t}%,fornecedor.ilike.%${t}%,orgao.ilike.%${t}%`);
  }
  if (uf) consulta = consulta.eq("uf", uf);
  const { data } = await consulta;
  const linhas = data ?? [];

  const porEmpresa = new Map<string, { nome: string; itens: number; valor: number; ufs: Set<string>; ultima: string }>();
  for (const l of linhas) {
    const k = l.fornecedor_cnpj || l.fornecedor || "?";
    const e = porEmpresa.get(k) ?? { nome: l.fornecedor ?? "?", itens: 0, valor: 0, ufs: new Set<string>(), ultima: "" };
    e.itens += 1;
    e.valor += Number(l.quantidade ?? 0) * Number(l.valor_unitario ?? 0);
    if (l.uf) e.ufs.add(l.uf);
    if (l.data && l.data > e.ultima) e.ultima = l.data;
    porEmpresa.set(k, e);
  }
  const ranking = [...porEmpresa.values()].sort((a, b) => b.valor - a.valor).slice(0, 40);

  return (
    <>
      <Titulo voltar="/prospeccao" subtitulo="Quem ganhou os itens de ferro fundido dos editais (resultado do PNCP) e por quanto">
        Concorrentes e preços
      </Titulo>

      <form className="mb-4 flex flex-wrap gap-2" action="/prospeccao/concorrentes">
        <input name="q" defaultValue={q} placeholder="Buscar peça, DN, empresa ou órgão (ex.: curva 90 200)" aria-label="Buscar" className="min-h-11 min-w-0 flex-1 rounded-xl border border-borda bg-superficie px-3 text-sm" />
        <input name="uf" defaultValue={uf} placeholder="UF" maxLength={2} aria-label="Estado" className="min-h-11 w-16 rounded-xl border border-borda bg-superficie px-2 text-sm uppercase" />
        <button className="min-h-11 rounded-xl bg-marca px-4 text-sm font-semibold text-sobre-marca">Filtrar</button>
      </form>

      {!linhas.length ? (
        <Painel titulo="Ainda sem resultados">
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-texto-suave">
            <Swords className="size-8 text-marca" aria-hidden />
            O robô busca o resultado de cada edital depois que ele encerra (2 vezes por dia). Os primeiros aparecem aqui em alguns dias.
          </div>
        </Painel>
      ) : (
        <>
          <Painel titulo="Quem mais ganha" extra={`${porEmpresa.size} empresas`} className="mb-4">
            <div className="divide-y divide-borda">
              {ranking.map((e) => (
                <div key={e.nome} className="flex items-center gap-3 px-4 py-3 md:px-[18px]">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{e.nome}</p>
                    <p className="truncate text-xs text-texto-suave">
                      {e.itens} {e.itens === 1 ? "item ganho" : "itens ganhos"} · {[...e.ufs].sort().join(", ")} · último {dataCurta(e.ultima)}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">{moeda(e.valor)}</span>
                </div>
              ))}
            </div>
          </Painel>

          <Painel titulo="Preços ganhos, item a item" extra={`${linhas.length}${linhas.length === 5000 ? "+" : ""}`}>
            <div className="divide-y divide-borda">
              {linhas.slice(0, 300).map((l) => {
                const desc = l.valor_estimado && l.valor_unitario ? 1 - Number(l.valor_unitario) / Number(l.valor_estimado) : null;
                return (
                  <div key={`${l.numero_controle}-${l.item}-${l.fornecedor}`} className="px-4 py-3 md:px-[18px]">
                    <p className="line-clamp-2 text-sm">{l.descricao}</p>
                    <p className="text-xs text-texto-suave">
                      <span className="font-semibold text-texto">
                        {moeda(l.valor_unitario)}/{l.unidade || "un"}
                      </span>
                      {l.valor_estimado ? ` · estimado ${moeda(l.valor_estimado)}` : ""}
                      {desc !== null && desc > 0 ? ` (−${Math.round(desc * 100)}%)` : ""} · {l.quantidade} {l.unidade} · {l.fornecedor} · {l.orgao} ({l.uf}) · {dataCurta(l.data)}
                    </p>
                  </div>
                );
              })}
            </div>
          </Painel>
        </>
      )}
    </>
  );
}
