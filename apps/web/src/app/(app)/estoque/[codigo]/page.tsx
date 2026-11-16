import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  SlidersHorizontal,
} from "lucide-react";
import {
  calcularPrecoItem,
  formatarMultiplicador,
  MULTIPLICADOR_PADRAO,
} from "@mt-saneamento/regras";
import { SeloStatus } from "@/components/selo-status";
import { Aviso, Cartao, Titulo } from "@/components/ui";
import { dataHora, moeda, qtd } from "@/lib/formato";
import { lancaEstoque, veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const dynamic = "force-dynamic";

const NOME_TIPO: Record<string, string> = {
  INICIAL: "Estoque inicial",
  ENTRADA: "Entrada",
  SAIDA: "Saída",
  AJUSTE_ENTRADA: "Ajuste (+)",
  AJUSTE_SAIDA: "Ajuste (−)",
  TRANSF_ENTRADA: "Transferência (+)",
  TRANSF_SAIDA: "Transferência (−)",
};
const SAI = new Set(["SAIDA", "AJUSTE_SAIDA", "TRANSF_SAIDA"]);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ codigo: string }>;
}): Promise<Metadata> {
  return { title: decodeURIComponent((await params).codigo) };
}

export default async function Produto({
  params,
  searchParams,
}: {
  params: Promise<{ codigo: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  const codigo = decodeURIComponent((await params).codigo);
  const { ok } = await searchParams;
  const s = await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  const { data: p } = await supabase
    .from("estoque_valorizado")
    .select("*")
    .eq("codigo", codigo)
    .maybeSingle();
  if (!p?.id) notFound();
  const [{ data: hist }, { data: disp }, { data: caminho }] = await Promise.all([
    supabase.rpc("historico_produto", { produto: p.id, limite: 100 }),
    supabase
      .from("disponibilidade")
      .select("marca, reservado, disponivel")
      .eq("produto_id", p.id),
    supabase.from("compras_a_caminho").select("a_caminho, compras").eq("produto_id", p.id).maybeSingle(),
  ]);
  const reservadoPorMarca = new Map(
    (disp ?? [])
      .filter((d) => Number(d.reservado) > 0)
      .map((d) => [
        d.marca!,
        { reservado: Number(d.reservado), disponivel: Number(d.disponivel) },
      ]),
  );
  const marcas = Object.entries((p.por_marca ?? {}) as Record<string, number>);
  const custo = veCusto(s.papel);
  const editaCadastro = ["admin", "gerente", "vendas"].includes(s.papel);
  // Preço de venda (com IPI) = custo × multiplicador do produto (ou o padrão × 1,5), arredondado para cima.
  const { data: cad } = custo
    ? await supabase
        .from("produtos")
        .select("multiplicador, aliquota_ipi")
        .eq("id", p.id)
        .maybeSingle()
    : { data: null };
  const multVenda =
    cad?.multiplicador == null
      ? MULTIPLICADOR_PADRAO
      : Number(cad.multiplicador);
  const ipiVenda =
    cad?.aliquota_ipi == null ? 0.0325 : Number(cad.aliquota_ipi);
  const venda =
    p.valor_unitario == null
      ? null
      : calcularPrecoItem({
          custoComIpi: Number(p.valor_unitario),
          multiplicador: multVenda,
          aliquotaIpi: ipiVenda,
        });
  const precoVenda = venda?.precoComIpi ?? null;

  return (
    <>
      <Titulo voltar="/estoque">Produto</Titulo>
      {ok ? (
        <div className="mb-4">
          <Aviso tipo="ok">{ok}</Aviso>
        </div>
      ) : null}
      <Cartao className="mb-4 p-4">
        <p className="text-xs text-texto-suave">
          {p.categoria} · {p.codigo}
          {p.pn ? <span className="ml-1.5 rounded-full border border-borda-forte px-2 py-0.5 font-semibold text-texto">PN {p.pn}</span> : null}
        </p>
        <h2 className="mt-1 text-lg font-bold leading-snug">{p.descricao}</h2>
        <div className="mt-3 flex items-end justify-between">
          <div>
            <p className="num text-3xl font-bold">{qtd(p.saldo)}</p>
            <p className="text-sm text-texto-suave">
              {p.unidade} · mínimo {qtd(p.estoque_minimo)}
            </p>
          </div>
          <SeloStatus status={p.status} className="text-sm" />
        </div>
        {caminho && Number(caminho.a_caminho) > 0 ? (
          <p className="mt-3 rounded-xl bg-alerta-fundo px-3 py-2 text-sm text-alerta">
            <strong className="num">
              {qtd(caminho.a_caminho)} {p.unidade}
            </strong>{" "}
            a caminho (compra{(caminho.compras ?? []).length > 1 ? "s" : ""}{" "}
            {(caminho.compras ?? []).map((n, k) => (
              <span key={n}>
                {k ? ", " : ""}
                <Link href={`/estoque/compras/${n}`} className="font-semibold underline">
                  nº {n}
                </Link>
              </span>
            ))}
            )
          </p>
        ) : null}
        {custo ? (
          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-borda pt-3 text-sm">
            <div>
              <dt className="text-texto-suave">Valor unitário (c/ IPI)</dt>
              <dd className="num font-semibold">
                {p.valor_unitario === null
                  ? "Sem valor"
                  : moeda(p.valor_unitario)}
              </dd>
            </div>
            <div>
              <dt className="text-texto-suave">Valor total</dt>
              <dd className="num font-semibold">{moeda(p.valor_total)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-texto-suave">
                Preço de venda (custo × {formatarMultiplicador(multVenda)},
                arredondado para cima)
              </dt>
              <dd className="num font-semibold">
                {precoVenda === null ? "—" : moeda(precoVenda)}
                {venda ? (
                  <span className="block text-xs font-normal text-texto-suave">
                    sem IPI {moeda(venda.precoSemIpi)} · IPI{" "}
                    {String(Math.round(ipiVenda * 10000) / 100).replace(
                      ".",
                      ",",
                    )}
                    %
                  </span>
                ) : null}
              </dd>
            </div>
          </dl>
        ) : null}
      </Cartao>

      {lancaEstoque(s.papel) ? (
        <div className="mb-4 grid grid-cols-3 gap-2">
          <Link
            href={`/estoque/lancar?codigo=${encodeURIComponent(p.codigo!)}&tipo=ENTRADA`}
            className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl bg-ok-fundo text-sm font-semibold text-ok"
          >
            <ArrowDownToLine className="size-5" aria-hidden /> Entrada
          </Link>
          <Link
            href={`/estoque/lancar?codigo=${encodeURIComponent(p.codigo!)}&tipo=SAIDA`}
            className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl bg-perigo-fundo text-sm font-semibold text-perigo"
          >
            <ArrowUpFromLine className="size-5" aria-hidden /> Saída
          </Link>
          <Link
            href={`/estoque/${encodeURIComponent(p.codigo!)}/ajustar`}
            className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl bg-superficie-2 text-sm font-semibold"
          >
            <SlidersHorizontal className="size-5" aria-hidden /> Ajuste
          </Link>
        </div>
      ) : editaCadastro ? (
        <Link
          href={`/estoque/${encodeURIComponent(p.codigo!)}/ajustar`}
          className="mb-4 flex min-h-12 items-center justify-center gap-2 rounded-xl border border-borda-forte bg-superficie text-sm font-semibold"
        >
          <SlidersHorizontal className="size-5" aria-hidden /> Ajuste: editar
          nome, valor e cadastro
        </Link>
      ) : null}

      {p.tem_marca_negativa ? (
        <div className="mb-4">
          <Aviso tipo="erro">
            Uma das marcas está com saldo negativo. Confira as saídas ou faça um
            ajuste com motivo.
          </Aviso>
        </div>
      ) : null}
      {p.em_revisao ? (
        <div className="mb-4">
          <Aviso>Em revisão: {p.obs_revisao}</Aviso>
        </div>
      ) : null}

      <h3 className="mb-2 text-sm font-semibold text-texto-suave">
        Saldo por marca
      </h3>
      <Cartao className="mb-6 divide-y divide-borda">
        {marcas.length ? (
          marcas.map(([m, q]) => (
            <div
              key={m}
              className="flex items-center justify-between px-4 py-3 text-sm"
            >
              <span>
                {m}
                {reservadoPorMarca.get(m) ? (
                  <span className="block text-xs text-texto-suave">
                    {qtd(reservadoPorMarca.get(m)!.reservado)} reservado para
                    pedidos · disponível{" "}
                    {qtd(reservadoPorMarca.get(m)!.disponivel)}
                  </span>
                ) : null}
              </span>
              <span
                className={`num font-semibold ${q < 0 ? "text-perigo" : ""}`}
              >
                {qtd(q)}
              </span>
            </div>
          ))
        ) : (
          <p className="px-4 py-3 text-sm text-texto-suave">
            Sem saldo em nenhuma marca.
          </p>
        )}
      </Cartao>

      <h3 className="mb-2 text-sm font-semibold text-texto-suave">Histórico</h3>
      <Cartao className="divide-y divide-borda">
        {hist?.length ? (
          hist.map((m) => (
            <div
              key={m.id}
              className="flex items-start gap-3 px-4 py-3 text-sm"
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {NOME_TIPO[m.tipo] ?? m.tipo} · {m.marca}
                </p>
                <p className="text-xs text-texto-suave">
                  {dataHora(m.ocorrido_em)} · {m.autor}
                </p>
                {m.motivo || m.documento || m.observacoes ? (
                  <p className="mt-0.5 text-xs text-texto-suave">
                    {[m.motivo, m.documento, m.observacoes]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                ) : null}
              </div>
              <span
                className={`num font-semibold ${SAI.has(m.tipo) ? "text-perigo" : "text-ok"}`}
              >
                {SAI.has(m.tipo) ? "−" : "+"}
                {qtd(m.quantidade)}
              </span>
            </div>
          ))
        ) : (
          <p className="px-4 py-3 text-sm text-texto-suave">
            Nenhuma movimentação.
          </p>
        )}
      </Cartao>
    </>
  );
}
