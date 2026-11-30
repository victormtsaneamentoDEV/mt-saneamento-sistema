import { formatarMultiplicador } from "@mt-saneamento/regras";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine } from "lucide-react";
import { Aviso, Cartao, Titulo } from "@/components/ui";
import { dataHora, moeda, qtd } from "@/lib/formato";
import { lancaEstoque, veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { podeEditarCadastro } from "./acoes";
import { FormCadastro, FormSaldo, FormValor } from "./forms";

export const metadata: Metadata = { title: "Ajustar produto" };
export const dynamic = "force-dynamic";

export default async function Ajustar({
  params,
}: {
  params: Promise<{ codigo: string }>;
}) {
  const codigo = decodeURIComponent((await params).codigo);
  const s = await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  const { data: p } = await supabase
    .from("produtos")
    .select(
      "id, codigo, descricao, categoria_id, dn, pn, medida, unidade, estoque_minimo, codigo_sap, multiplicador, aliquota_ipi, ativo, em_revisao, obs_revisao",
    )
    .eq("codigo", codigo)
    .maybeSingle();
  if (!p) notFound();
  const lanca = lancaEstoque(s.papel);
  const edita = await podeEditarCadastro(s.papel);
  const custo = veCusto(s.papel);
  const [
    { data: categorias },
    { data: ev },
    { data: custos },
    { count: movs },
    { data: saldosMarca },
    { data: marcas },
  ] = await Promise.all([
    supabase.from("categorias").select("id, nome").order("nome"),
    supabase
      .from("estoque_valorizado")
      .select("saldo, valor_unitario")
      .eq("id", p.id)
      .maybeSingle(),
    custo
      ? supabase
          .from("custos")
          .select("id, custo_com_ipi, fonte, vigente_desde, marca_id")
          .eq("produto_id", p.id)
          .order("vigente_desde", { ascending: false })
          .limit(10)
      : Promise.resolve({ data: null }),
    supabase
      .from("movimentos")
      .select("id", { count: "exact", head: true })
      .eq("produto_id", p.id),
    supabase.from("saldos_marca").select("marca_id, saldo").eq("produto_id", p.id),
    supabase.from("marcas").select("id, nome").eq("ativa", true).order("prioridade"),
  ]);
  const nomeMarca = new Map((marcas ?? []).map((m) => [m.id, m.nome]));
  const href = (tipo: string) =>
    `/estoque/lancar?codigo=${encodeURIComponent(p.codigo)}&tipo=${tipo}`;

  return (
    <>
      <Titulo voltar={`/estoque/${encodeURIComponent(p.codigo)}`}>
        Ajustar produto
      </Titulo>
      <Cartao className="mb-5 p-4">
        <p className="text-xs text-texto-suave">{p.codigo}</p>
        <p className="font-semibold leading-snug">{p.descricao}</p>
        <p className="num mt-1 text-sm text-texto-suave">
          Saldo {qtd(ev?.saldo)} {p.unidade}
          {custo
            ? ` · valor ${ev?.valor_unitario == null ? "sem valor" : moeda(ev.valor_unitario)}`
            : ""}
        </p>
      </Cartao>

      {lanca ? (
        <section className="mb-6">
          <h2 className="mb-3 text-[17px] font-semibold">Ajustar quantidade</h2>
          <div className="grid grid-cols-3 gap-2">
            <Link
              href={href("AJUSTE_ENTRADA")}
              className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl bg-ok-fundo text-sm font-semibold text-ok"
            >
              <ArrowDownToLine className="size-5" aria-hidden /> Ajuste (+)
            </Link>
            <Link
              href={href("AJUSTE_SAIDA")}
              className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl bg-perigo-fundo text-sm font-semibold text-perigo"
            >
              <ArrowUpFromLine className="size-5" aria-hidden /> Ajuste (−)
            </Link>
            <Link
              href={href("TRANSFERENCIA")}
              className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl bg-superficie-2 text-sm font-semibold"
            >
              <ArrowLeftRight className="size-5" aria-hidden /> Trocar marca
            </Link>
          </div>
          <p className="mt-2 text-xs text-texto-suave">
            Ajuste de quantidade sempre pede o motivo e fica no histórico do
            produto.
          </p>
          <h3 className="mb-2 mt-4 text-sm font-semibold">Corrigir saldo por marca</h3>
          <FormSaldo
            key={(saldosMarca ?? []).map((x) => `${x.marca_id}:${x.saldo}`).join("|")}
            produtoId={p.id}
            codigo={p.codigo}
            unidade={p.unidade}
            saldos={(saldosMarca ?? [])
              .filter((x) => Number(x.saldo) !== 0)
              .map((x) => ({ marcaId: x.marca_id!, nome: nomeMarca.get(x.marca_id!) ?? `Marca ${x.marca_id}`, saldo: Number(x.saldo) }))}
            marcas={marcas ?? []}
          />
        </section>
      ) : null}

      {edita ? (
        <>
          <section className="mb-6">
            <h2 className="mb-3 text-[17px] font-semibold">Cadastro</h2>
            <FormCadastro
              produto={{
                id: p.id,
                codigo: p.codigo,
                descricao: p.descricao,
                categoriaId: p.categoria_id ? String(p.categoria_id) : "",
                dn: p.dn ? String(p.dn) : "",
                pn: p.pn ?? "",
                medida: p.medida ?? "",
                unidade: p.unidade,
                estoqueMinimo: String(p.estoque_minimo).replace(".", ","),
                codigoSap: p.codigo_sap ?? "",
                multiplicador:
                  p.multiplicador == null
                    ? ""
                    : formatarMultiplicador(Number(p.multiplicador)),
                ipi: String(
                  Math.round(Number(p.aliquota_ipi ?? 0.0325) * 10000) / 100,
                ).replace(".", ","),
                ativo: p.ativo,
                emRevisao: p.em_revisao,
                obsRevisao: p.obs_revisao ?? "",
              }}
              categorias={categorias ?? []}
              unidadeTravada={Boolean(movs)}
            />
          </section>

          <section id="valor" className="mb-6 scroll-mt-20">
            <h2 className="mb-3 text-[17px] font-semibold">Valor (custo com IPI)</h2>
            <FormValor
              produtoId={p.id}
              codigo={p.codigo}
              atual={ev?.valor_unitario ?? null}
            />
            {custos?.length ? (
              <Cartao className="mt-3 divide-y divide-borda">
                <p className="px-4 py-2 text-xs font-semibold text-texto-suave">
                  Histórico do valor
                </p>
                {custos.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-start gap-3 px-4 py-2.5 text-sm"
                  >
                    <span className="num w-24 shrink-0 font-semibold">
                      {moeda(c.custo_com_ipi)}
                    </span>
                    <span className="min-w-0 flex-1 text-xs text-texto-suave">
                      {dataHora(c.vigente_desde)} · {c.fonte}
                      {c.marca_id ? " · por marca" : ""}
                    </span>
                  </div>
                ))}
              </Cartao>
            ) : null}
          </section>
        </>
      ) : (
        <Aviso>
          Nome, categoria e valor do produto são alterados por Admin, Gerente ou
          Vendas.
        </Aviso>
      )}
    </>
  );
}
