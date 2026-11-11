import { CODIGO_XP_SP } from "@/lib/itens-ocultos";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Cartao, Titulo, cx } from "@/components/ui";
import { dataHora, moeda } from "@/lib/formato";
import { veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { BuscaPreco } from "./busca";
import { FormImportar } from "./importar";

export const metadata: Metadata = { title: "Tabelas de preço" };
export const dynamic = "force-dynamic";
// Importar uma tabela (ler o Excel + gravar ~7 mil itens) pode levar alguns segundos.
export const maxDuration = 60;

const data = (iso: string) => iso.split("-").reverse().join("/");

export default async function Tabelas({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const s = await exigirSessaoAtiva();
  if (!veCusto(s.papel)) redirect("/mais");
  const supabase = await clienteServidor();
  const [{ data: tabelas }, { data: vigentes }, precos] = await Promise.all([
    supabase
      .from("tabelas_preco")
      .select(
        "id, modalidade, emitida_em, registro, itens, importada_em, arquivo, marcas(nome)",
      )
      .order("emitida_em", { ascending: false })
      .order("id", { ascending: false }),
    supabase.from("tabelas_vigentes").select("id"),
    q && q.trim().length >= 2
      ? supabase
          .rpc("buscar_precos", { termo: q })
          .not("descricao", "imatch", CODIGO_XP_SP)
          .range(0, 59)
      : Promise.resolve({ data: null }),
  ]);
  const ids = new Set((vigentes ?? []).map((v) => v.id));

  return (
    <>
      <Titulo voltar="/mais">Tabelas de preço</Titulo>

      <h2 className="mb-2 text-sm font-semibold text-texto-suave">
        Consultar preço (tabelas vigentes)
      </h2>
      <BuscaPreco />
      {precos.data ? (
        <Cartao className="mb-6 mt-3 divide-y divide-borda">
          {precos.data.length ? (
            precos.data.map((p) => (
              <Link
                key={`${p.tabela_id}-${p.codigo}`}
                href={`/mais/tabelas/preco/${encodeURIComponent(p.codigo!)}`}
                className="flex items-center gap-3 px-4 py-2.5 hover:bg-superficie-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{p.descricao}</p>
                  <p className="text-xs text-texto-suave">
                    {p.marca} {p.modalidade} · cód. {p.codigo} · IPI{" "}
                    {(Number(p.ipi) * 100).toLocaleString("pt-BR")}% ·{" "}
                    {p.unidade}
                  </p>
                </div>
                <div className="text-right">
                  <p className="num text-sm font-semibold">
                    {moeda(p.preco_com_ipi)}
                  </p>
                  <p className="num text-xs text-texto-suave">
                    s/ IPI {moeda(p.preco_sem_ipi)}
                  </p>
                </div>
              </Link>
            ))
          ) : (
            <p className="px-4 py-4 text-center text-sm text-texto-suave">
              Nenhum preço encontrado.
            </p>
          )}
        </Cartao>
      ) : (
        <div className="mb-6" />
      )}

      {s.papel !== "leitura" ? (
        <>
          <h2 className="mb-2 text-sm font-semibold text-texto-suave">
            Chegou tabela nova da PAM?
          </h2>
          <div className="mb-6">
            <FormImportar />
          </div>
        </>
      ) : null}

      <h2 className="mb-2 text-sm font-semibold text-texto-suave">
        Tabelas importadas
      </h2>
      <Cartao className="divide-y divide-borda">
        {(tabelas ?? []).map((t) => (
          <Link
            key={t.id}
            href={`/mais/tabelas/${t.id}`}
            className="flex items-center gap-3 px-4 py-3 hover:bg-superficie-2"
          >
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {t.marcas?.nome} {t.modalidade} · {data(t.emitida_em)}
                {t.registro ? (
                  <span className="text-texto-suave"> · {t.registro}</span>
                ) : null}
              </p>
              <p className="truncate text-xs text-texto-suave">
                {t.itens.toLocaleString("pt-BR")} itens · importada em{" "}
                {dataHora(t.importada_em)}
              </p>
            </div>
            <span
              className={cx(
                "rounded-full px-2 py-0.5 text-xs font-semibold",
                ids.has(t.id)
                  ? "bg-ok-fundo text-ok"
                  : "bg-neutro-fundo text-neutro",
              )}
            >
              {ids.has(t.id) ? "vigente" : "histórico"}
            </span>
            <ChevronRight className="size-4 text-texto-suave" aria-hidden />
          </Link>
        ))}
      </Cartao>
    </>
  );
}
