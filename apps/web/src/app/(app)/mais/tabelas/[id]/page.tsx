import { CODIGO_XP_SP } from "@/lib/itens-ocultos";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Aviso, Cartao, Titulo, cx } from "@/components/ui";
import { dataHora, moeda } from "@/lib/formato";
import { veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { ApagarTabela } from "./apagar";
import { AtualizarCustos } from "./custos-estoque";
import { plural } from "@/lib/plural";

export const metadata: Metadata = { title: "Tabela de preço" };
export const dynamic = "force-dynamic";

const data = (iso: string) => iso.split("-").reverse().join("/");
const pct = (v: number | null) =>
  v === null
    ? ""
    : `${v > 0 ? "+" : ""}${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;

export default async function Tabela({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    importada?: string;
    rejeitadas?: string;
    avisos?: string;
    ver?: string;
  }>;
}) {
  const id = Number((await params).id);
  const sp = await searchParams;
  const s = await exigirSessaoAtiva();
  if (!veCusto(s.papel)) redirect("/mais");
  const supabase = await clienteServidor();
  const ver = ["subiram", "baixaram", "novos", "removidos"].includes(
    sp.ver ?? "",
  )
    ? sp.ver!
    : "subiram";
  // Contagens vêm do banco (a API limita listas a 1.000 linhas); a lista mostra só os 100 primeiros da aba escolhida.
  let lista = supabase
    .rpc("diferencas_tabela", { tabela: id })
    .not("descricao", "imatch", CODIGO_XP_SP);
  if (ver === "subiram")
    lista = lista
      .eq("situacao", "ALTERADO")
      .gt("variacao", 0)
      .order("variacao", { ascending: false });
  if (ver === "baixaram")
    lista = lista
      .eq("situacao", "ALTERADO")
      .lt("variacao", 0)
      .order("variacao", { ascending: true });
  if (ver === "novos") lista = lista.eq("situacao", "NOVO").order("descricao");
  if (ver === "removidos")
    lista = lista.eq("situacao", "REMOVIDO").order("descricao");
  const [{ data: t }, { data: resumoBruto }, { data: itens }, { data: vigente }, { data: custosNovos }] =
    await Promise.all([
      supabase
        .from("tabelas_preco")
        .select("*, marcas(nome)")
        .eq("id", id)
        .maybeSingle(),
      supabase.rpc("resumo_diferencas_tabela", { tabela: id }),
      lista.limit(100),
      supabase.from("tabelas_vigentes").select("id").eq("id", id).maybeSingle(),
      // Custo do estoque que muda com esta tabela (só vale para a CIF vigente; a função ignora FOB).
      supabase.rpc("custos_pela_tabela", { tabela: id }).range(0, 1999),
    ]);
  if (!t) notFound();
  const r = (resumoBruto ?? {}) as {
    alterados: number;
    subiram: number;
    baixaram: number;
    novos: number;
    removidos: number;
    media: number | null;
    tem_anterior: boolean;
  };
  const contagem: Record<string, number> = {
    subiram: r.subiram,
    baixaram: r.baixaram,
    novos: r.novos,
    removidos: r.removidos,
  };
  const rotulos: Record<string, string> = {
    subiram: "Subiram",
    baixaram: "Baixaram",
    novos: "Novos",
    removidos: "Saíram",
  };
  const atual = itens ?? [];

  return (
    <>
      <Titulo voltar="/mais/tabelas">
        {t.marcas?.nome} {t.modalidade} · {data(t.emitida_em)}
      </Titulo>
      {sp.importada ? (
        <div className="mb-4">
          <Aviso tipo="ok">
            Tabela importada com {t.itens.toLocaleString("pt-BR")} itens.
            {Number(sp.rejeitadas)
              ? ` ${plural(Number(sp.rejeitadas), "linha sem preço (\"Sob Consulta\") ficou", "linhas sem preço (\"Sob Consulta\") ficaram")} de fora.`
              : ""}
            {Number(sp.avisos)
              ? ` ${plural(Number(sp.avisos), "código repetido na tabela entrou", "códigos repetidos na tabela entraram")} uma vez só.`
              : ""}
          </Aviso>
        </div>
      ) : null}

      <Cartao className="mb-4 grid grid-cols-2 gap-3 p-4 text-sm">
        <div>
          <p className="text-texto-suave">Registro</p>
          <p className="font-medium">{t.registro || "—"}</p>
        </div>
        <div>
          <p className="text-texto-suave">Validade</p>
          <p className="font-medium">{t.validade ?? "—"}</p>
        </div>
        <div>
          <p className="text-texto-suave">Itens</p>
          <p className="num font-medium">{t.itens.toLocaleString("pt-BR")}</p>
        </div>
        <div>
          <p className="text-texto-suave">Importada</p>
          <p className="font-medium">{dataHora(t.importada_em)}</p>
        </div>
        <div className="col-span-2">
          <p className="text-texto-suave">Arquivo</p>
          <p className="truncate font-medium">{t.arquivo ?? "—"}</p>
        </div>
      </Cartao>

      <h2 className="mb-3 text-[17px] font-semibold">
        O que mudou em relação à tabela anterior
      </h2>
      {r.tem_anterior ? (
        <>
          <p className="mb-3 text-sm text-texto-suave">
            {Number(r.alterados).toLocaleString("pt-BR")} itens mudaram de preço
            {r.media !== null ? ` (média ${pct(Number(r.media))})` : ""}
            {r.novos ? ` · ${r.novos} novos` : ""}
            {r.removidos ? ` · ${r.removidos} saíram` : ""}.
          </p>
          <div className="mb-3 flex gap-2 overflow-x-auto">
            {Object.keys(rotulos).map((k) => (
              <Link
                key={k}
                href={`/mais/tabelas/${id}?ver=${k}`}
                replace
                scroll={false}
                className={cx(
                  "shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium",
                  k === ver
                    ? "border-marca bg-marca text-sobre-marca"
                    : "border-borda bg-superficie",
                )}
              >
                {rotulos[k]} ({Number(contagem[k] ?? 0).toLocaleString("pt-BR")}
                )
              </Link>
            ))}
          </div>
          <Cartao className="divide-y divide-borda">
            {atual.map((d) => (
              <Link
                key={d.codigo}
                href={`/mais/tabelas/preco/${encodeURIComponent(d.codigo)}`}
                className="flex items-center gap-3 px-4 py-2.5 hover:bg-superficie-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{d.descricao}</p>
                  <p className="num text-xs text-texto-suave">
                    cód. {d.codigo}
                    {d.preco_anterior !== null && d.preco_novo !== null
                      ? ` · ${moeda(d.preco_anterior)} → ${moeda(d.preco_novo)}`
                      : ""}
                  </p>
                </div>
                <span
                  className={cx(
                    "num text-sm font-semibold",
                    d.situacao === "NOVO"
                      ? "text-ok"
                      : d.situacao === "REMOVIDO"
                        ? "text-neutro"
                        : Number(d.variacao) > 0
                          ? "text-perigo"
                          : "text-ok",
                  )}
                >
                  {d.situacao === "ALTERADO"
                    ? pct(Number(d.variacao))
                    : d.situacao === "NOVO"
                      ? moeda(d.preco_novo)
                      : "saiu"}
                </span>
              </Link>
            ))}
            {!atual.length ? (
              <p className="px-4 py-4 text-center text-sm text-texto-suave">
                Nenhum item.
              </p>
            ) : null}
            {(contagem[ver] ?? 0) > 100 ? (
              <p className="px-4 py-3 text-center text-xs text-texto-suave">
                Mostrando os 100{" "}
                {ver === "subiram"
                  ? "que mais subiram"
                  : ver === "baixaram"
                    ? "que mais baixaram"
                    : "primeiros"}{" "}
                de {Number(contagem[ver]).toLocaleString("pt-BR")}.
              </p>
            ) : null}
          </Cartao>
        </>
      ) : (
        <p className="text-sm text-texto-suave">
          Esta é a tabela mais antiga desta modalidade: não há anterior para
          comparar.
        </p>
      )}

      {vigente && t.modalidade === "CIF" ? (
        <section className="mt-6">
          <h2 className="mb-3 text-[17px] font-semibold">Custo do estoque</h2>
          {custosNovos?.length ? (
            <>
              <p className="mb-3 text-sm text-texto-suave">
                {plural(custosNovos.length, "produto do estoque tem", "produtos do estoque têm")} o código desta tabela com
                preço diferente do custo atual.
              </p>
              <Cartao className="mb-3 divide-y divide-borda">
                {custosNovos.slice(0, 100).map((c) => (
                  <div key={c.produto_id} className="flex items-center gap-3 px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{c.produto}</p>
                      <p className="num truncate text-xs text-texto-suave">
                        cód. {c.codigo} · {c.descricao_tabela}
                      </p>
                    </div>
                    <span className="num shrink-0 text-right text-sm">
                      <span className="block text-xs text-texto-suave line-through">
                        {c.custo_atual === null ? "sem custo" : moeda(c.custo_atual)}
                      </span>
                      <strong>{moeda(c.custo_novo)}</strong>
                    </span>
                  </div>
                ))}
                {custosNovos.length > 100 ? (
                  <p className="px-4 py-3 text-center text-xs text-texto-suave">
                    Mostrando 100 de {custosNovos.length.toLocaleString("pt-BR")}.
                  </p>
                ) : null}
              </Cartao>
              {s.papel === "admin" ? (
                <AtualizarCustos id={id} total={custosNovos.length} />
              ) : (
                <p className="text-sm text-texto-suave">Só o Admin atualiza o custo do estoque.</p>
              )}
            </>
          ) : (
            <p className="text-sm text-texto-suave">
              O custo do estoque já está igual a esta tabela em todos os produtos com código PAM.
            </p>
          )}
        </section>
      ) : null}

      {s.papel === "admin" ? <ApagarTabela id={id} /> : null}
    </>
  );
}
