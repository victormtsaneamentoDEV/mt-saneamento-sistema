import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import {
  calcularPrecoItem,
  formatarMultiplicador,
  MULTIPLICADOR_PADRAO,
} from "@mt-saneamento/regras";
import { Cartao, Titulo } from "@/components/ui";
import { moeda } from "@/lib/formato";
import { veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Histórico de preço" };
export const dynamic = "force-dynamic";

const data = (iso: string) => iso.split("-").reverse().join("/");

export default async function Preco({
  params,
}: {
  params: Promise<{ codigo: string }>;
}) {
  const codigo = decodeURIComponent((await params).codigo);
  const s = await exigirSessaoAtiva();
  if (!veCusto(s.papel)) redirect("/mais");
  const supabase = await clienteServidor();
  const [{ data: vig }, { data: hist }, { data: cfg }] = await Promise.all([
    supabase
      .from("precos_vigentes")
      .select("*")
      .eq("codigo", codigo)
      .order("modalidade"),
    supabase.rpc("historico_preco", { codigo_item: codigo }),
    supabase
      .from("configuracoes")
      .select("valor")
      .eq("chave", "multiplicador_padrao")
      .maybeSingle(),
  ]);
  if (!vig?.length && !hist?.length) notFound();
  const mult = Number(cfg?.valor ?? MULTIPLICADOR_PADRAO);
  const desc = vig?.[0]?.descricao ?? "";

  return (
    <>
      <Titulo voltar="/mais/tabelas">Preço</Titulo>
      <Cartao className="mb-4 p-4">
        <p className="text-xs text-texto-suave">cód. SAP {codigo}</p>
        <p className="font-semibold leading-snug">{desc}</p>
      </Cartao>

      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        {(vig ?? []).map((v) => {
          const p = calcularPrecoItem({
            custoComIpi: Number(v.preco_com_ipi),
            multiplicador: mult,
            aliquotaIpi: Number(v.ipi),
          });
          return (
            <Cartao key={v.modalidade} className="p-4 text-sm">
              <p className="mb-2 font-semibold">
                {v.marca} {v.modalidade} · {data(v.emitida_em!)}
              </p>
              <dl className="num grid grid-cols-2 gap-y-1">
                <dt className="text-texto-suave">Custo s/ IPI</dt>
                <dd className="text-right">{moeda(v.preco_sem_ipi)}</dd>
                <dt className="text-texto-suave">IPI</dt>
                <dd className="text-right">
                  {(Number(v.ipi) * 100).toLocaleString("pt-BR")}%
                </dd>
                <dt className="text-texto-suave">Custo c/ IPI</dt>
                <dd className="text-right font-semibold">
                  {moeda(v.preco_com_ipi)}
                </dd>
                <dt className="text-texto-suave">
                  Venda (× {formatarMultiplicador(mult)})
                </dt>
                <dd className="text-right font-bold text-marca">
                  {moeda(p.precoComIpi)}
                </dd>
              </dl>
            </Cartao>
          );
        })}
      </div>

      <h2 className="mb-3 text-[17px] font-semibold">Histórico (com IPI)</h2>
      <Cartao className="divide-y divide-borda">
        {(hist ?? []).map((h, i, arr) => {
          const anterior = arr
            .slice(i + 1)
            .find((x) => x.modalidade === h.modalidade);
          const v = anterior
            ? (Number(h.preco_com_ipi) / Number(anterior.preco_com_ipi) - 1) *
              100
            : null;
          return (
            <div
              key={`${h.tabela_id}`}
              className="num flex items-center justify-between px-4 py-2.5 text-sm"
            >
              <span>
                {data(h.emitida_em)} · {h.modalidade}
              </span>
              <span>
                {moeda(h.preco_com_ipi)}
                {v !== null && Math.abs(v) >= 0.005 ? (
                  <span
                    className={`ml-2 text-xs ${v > 0 ? "text-perigo" : "text-ok"}`}
                  >
                    {v > 0 ? "+" : ""}
                    {v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%
                  </span>
                ) : null}
              </span>
            </div>
          );
        })}
      </Cartao>
    </>
  );
}
