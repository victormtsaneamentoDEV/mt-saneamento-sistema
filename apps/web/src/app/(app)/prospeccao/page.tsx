import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, Mail, MessageCircle, Plus, Target } from "lucide-react";
import { Painel, Pilula, Titulo, cx } from "@/components/ui";
import { ORIGENS, SITUACOES, TIPOS, dataCurta as dataBr, ehSituacao, ehTipo, filtroOrigem } from "@/lib/prospeccao";
import { moeda } from "@/lib/formato";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Prospecção" };
export const dynamic = "force-dynamic";

/** Hoje em Cuiabá (AAAA-MM-DD). */
function hoje(): string {
  return new Date(Date.now() - 4 * 3_600_000).toISOString().slice(0, 10);
}

export default async function Prospeccao({ searchParams }: { searchParams: Promise<{ q?: string; tipo?: string; sit?: string; uf?: string; origem?: string; wa?: string }> }) {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas"].includes(s.papel)) redirect("/");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const tipo = sp.tipo && ehTipo(sp.tipo) ? sp.tipo : "";
  const sit = sp.sit && (ehSituacao(sp.sit) || sp.sit === "atrasadas") ? sp.sit : "";
  const uf = (sp.uf ?? "").toUpperCase().slice(0, 2);
  const origem = sp.origem === "AUTO" || sp.origem === "MANUAL" ? sp.origem : "";
  const wa = sp.wa === "1";
  const h = hoje();

  const supabase = await clienteServidor();
  let consulta = supabase
    .from("prospeccao")
    .select("id, nome, tipo, uf, cidade, prioridade, situacao, proxima_acao, proxima_data, origem, compras_qtd, compras_valor, ultima_compra, email, whatsapp", { count: "exact" })
    .order("prioridade")
    .order("compras_valor", { ascending: false })
    .order("proxima_data", { ascending: true, nullsFirst: false })
    .order("nome")
    .limit(500);
  if (q) {
    const t = q.replace(/[%,()]/g, " ");
    consulta = consulta.or(`nome.ilike.%${t}%,cidade.ilike.%${t}%,produtos.ilike.%${t}%,cnpj.ilike.%${t.replace(/\D/g, "") || t}%`);
  }
  if (tipo) consulta = consulta.eq("tipo", tipo);
  if (uf) consulta = consulta.eq("uf", uf);
  if (origem) consulta = consulta.in("origem", filtroOrigem(origem));
  if (wa) consulta = consulta.not("whatsapp", "is", null);
  if (sit === "atrasadas") consulta = consulta.lte("proxima_data", h).not("situacao", "eq", "SEM_INTERESSE");
  else if (sit) consulta = consulta.eq("situacao", sit);
  const { data, count } = await consulta;
  const lista = data ?? [];
  const { data: todos } = await supabase.from("prospeccao").select("uf, situacao, proxima_data, origem").limit(20000);
  const ufs = [...new Set((todos ?? []).map((l) => l.uf).filter(Boolean) as string[])].sort();
  const captados = (todos ?? []).filter((l) => l.origem !== "MANUAL").length;
  const atrasadas = (todos ?? []).filter((l) => l.proxima_data && l.proxima_data <= h && l.situacao !== "SEM_INTERESSE").length;

  const url = (mud: Record<string, string>) => {
    const p = new URLSearchParams({ ...(q ? { q } : {}), ...(tipo ? { tipo } : {}), ...(sit ? { sit } : {}), ...(uf ? { uf } : {}), ...(origem ? { origem } : {}), ...(wa ? { wa: "1" } : {}), ...mud });
    for (const [k, v] of [...p.entries()]) if (!v) p.delete(k);
    const t = p.toString();
    return `/prospeccao${t ? `?${t}` : ""}`;
  };
  const loteHref = url({}).replace("/prospeccao", "/prospeccao/lote");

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
        {Object.entries(ORIGENS).map(([k, r]) => (
          <Pilula key={k || "todas"} href={url({ origem: k })} ativa={origem === k}>
            {r}
            {k === "AUTO" && captados ? ` (${captados})` : ""}
          </Pilula>
        ))}
      </div>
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
        {origem ? <input type="hidden" name="origem" value={origem} /> : null}
        <label className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-borda bg-superficie px-3 text-sm">
          <input type="checkbox" name="wa" value="1" defaultChecked={wa} /> Com WhatsApp
        </label>
        <input name="q" defaultValue={q} placeholder="Buscar (nome, cidade, CNPJ, produto)" aria-label="Buscar" className="min-h-11 min-w-0 flex-1 rounded-xl border border-borda bg-superficie px-3 text-sm" />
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

      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={loteHref} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-borda bg-superficie px-3.5 text-sm font-semibold hover:bg-superficie-2">
          <Mail className="size-4 text-marca" aria-hidden /> Enviar apresentação para estes ({lista.filter((p) => p.email).length} com e-mail)
        </Link>
        <a
          href={`/api/prospeccao/whatsapp?${new URLSearchParams({ ...(q ? { q } : {}), ...(tipo ? { tipo } : {}), ...(uf ? { uf } : {}), ...(sit ? { sit } : {}) }).toString()}`}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-borda bg-superficie px-3.5 text-sm font-semibold hover:bg-superficie-2"
        >
          <MessageCircle className="size-4 text-marca" aria-hidden /> Baixar planilha com WhatsApp
        </a>
        <Link href="/catalogo" target="_blank" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-borda bg-superficie px-3.5 text-sm font-semibold hover:bg-superficie-2">
          Catálogo (link público)
        </Link>
      </div>

      <Painel
        titulo="Carteira"
        extra={(count ?? 0) > lista.length ? `${lista.length} de ${count} (use os filtros)` : `${lista.length} ${lista.length === 1 ? "órgão/empresa" : "órgãos/empresas"}`}
      >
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
                  {p.compras_qtd ? (
                    <p className="truncate text-xs text-texto-suave">
                      {p.origem === "PNCP_CONSTRUTORA" ? "Obras de rede" : "Compras de ferro fundido"}: {p.compras_qtd}× · {moeda(p.compras_valor)}
                      {p.ultima_compra ? ` · última ${dataBr(p.ultima_compra)}` : ""}
                      {p.email ? "" : " · sem e-mail"}
                      {p.whatsapp ? " · WhatsApp" : ""}
                    </p>
                  ) : null}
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
