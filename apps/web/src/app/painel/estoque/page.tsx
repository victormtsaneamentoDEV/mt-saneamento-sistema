import type { Metadata } from "next";
import { inteiro } from "@/lib/formato";
import { carregarEstoque, urgencia } from "@/lib/paineis";
import { Bloco, ColunaFase, Indicador, Indicadores, ItensDoPedido, Quadro, SeloPrazo, SemPermissao, Vazio } from "../componentes";

export const metadata: Metadata = { title: "Painel do Estoque" };
export const dynamic = "force-dynamic";

/** Estoque (Victor, 14/12/2026): colunas pelas fases do setor — Para separar · Para paletizar — e compras chegando. */
export default async function PainelEstoque() {
  const d = await carregarEstoque();
  if (!d) {
    return (
      <Quadro area="estoque" titulo="Separar e paletizar">
        <SemPermissao />
      </Quadro>
    );
  }
  const separar = d.abertos.filter((p) => ["CONFERENCIA", "CONFIRMADO", "PAGO"].includes(p.etapa));
  const paletizar = d.abertos.filter((p) => p.etapa === "PALETIZADO");
  const chegando = d.abertos.filter((p) => p.etapa === "VENDIDO" || p.etapa === "FABRICACAO");
  const atrasados = [...separar, ...paletizar].filter((p) => urgencia(p.prazo_entrega) === "atrasado").length;
  const doEstoque = (p: (typeof d.abertos)[number]) => <ItensDoPedido itens={p.itens.filter((i) => i.situacao !== "FABRICAR")} maximo={4} />;
  return (
    <Quadro area="estoque" titulo="Separar e paletizar">
      <Indicadores>
        <Indicador rotulo="Para separar" valor={inteiro(separar.length)} />
        <Indicador rotulo="Para paletizar" valor={inteiro(paletizar.length)} />
        <Indicador rotulo="Atrasados" valor={inteiro(atrasados)} tom={atrasados > 0 ? "perigo" : "ok"} />
        <Indicador rotulo="Vindo aí" valor={inteiro(chegando.length)} detalhe="vendidos e na fábrica" />
      </Indicadores>
      <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[1fr_1fr_340px]">
        <ColunaFase titulo="Para separar" pedidos={separar} conteudo={doEstoque} maximo={3} vazio="Nada para separar" destaque />
        <ColunaFase titulo="Para paletizar" pedidos={paletizar} conteudo={doEstoque} maximo={3} vazio="Nada para paletizar" destaque />
        <div className="flex min-h-0 flex-col gap-4">
          <ColunaFase titulo="Vindo aí" pedidos={chegando} maximo={3} vazio="Nenhum" />
          {d.compras ? (
            <Bloco titulo="Compras chegando" extra={inteiro(d.compras.length)} className="flex-1">
              {d.compras.length === 0 ? (
                <Vazio>Nenhuma</Vazio>
              ) : (
                <ul className="divide-y divide-borda">
                  {d.compras.slice(0, 4).map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="min-w-0 truncate text-lg font-bold">{c.fornecedor}</span>
                      <SeloPrazo prazo={c.previsao} />
                    </li>
                  ))}
                  {d.compras.length > 4 ? <li className="pt-2 text-base font-semibold text-texto-suave">+ {d.compras.length - 4}</li> : null}
                </ul>
              )}
            </Bloco>
          ) : null}
        </div>
      </div>
    </Quadro>
  );
}
