import type { Metadata } from "next";
import { inteiro } from "@/lib/formato";
import { carregarPintura, type PedidoPainel } from "@/lib/paineis";
import { NOME_ETAPA } from "@/lib/pedidos";
import { ColunaFase, Indicador, Indicadores, ItensDoPedido, Quadro, SemPermissao } from "../componentes";

export const metadata: Metadata = { title: "Painel da Pintura" };
export const dynamic = "force-dynamic";

/**
 * Pintura (Victor, 14/12/2026), só para ver: ?local=fabrica = tubos (azul água / vermelho esgoto);
 * ?local=estoque = conexões e válvulas (preta); sem local = tudo.
 */
export default async function PainelPintura({ searchParams }: { searchParams: Promise<{ local?: string }> }) {
  const { local } = await searchParams;
  const d = await carregarPintura();
  const titulo = local === "fabrica" ? "Tubos a pintar (fábrica)" : local === "estoque" ? "Pintura preta" : "Peças a pintar";
  if (!d) {
    return (
      <Quadro area="pintura" titulo={titulo}>
        <SemPermissao />
      </Quadro>
    );
  }
  const pecas = (l: PedidoPainel[]) => l.reduce((s, p) => s + p.itens.reduce((t, i) => t + (i.unidade === "UN" ? i.quantidade : 1), 0), 0);
  const etapa = (p: PedidoPainel) => (
    <>
      <p className="mt-1 text-lg font-semibold text-texto-suave">{NOME_ETAPA[p.etapa]}</p>
      <ItensDoPedido itens={p.itens} maximo={4} />
    </>
  );
  const tubos = local !== "estoque";
  const pretas = local !== "fabrica";
  return (
    <Quadro area="pintura" titulo={titulo}>
      <Indicadores>
        <Indicador rotulo="Azul (água)" valor={inteiro(pecas(d.agua))} />
        <Indicador rotulo="Vermelho (esgoto)" valor={inteiro(pecas(d.esgoto))} />
        <Indicador rotulo="Preta (conexões e válvulas)" valor={inteiro(pecas(d.preta))} />
        <Indicador rotulo="Pedidos" valor={inteiro(new Set([...d.agua, ...d.esgoto, ...d.preta].map((p) => p.id)).size)} />
      </Indicadores>
      <div className={`grid min-h-0 flex-1 gap-4 ${tubos && pretas ? "xl:grid-cols-3" : tubos ? "xl:grid-cols-2" : ""}`}>
        {tubos ? <ColunaFase titulo="🔵 Azul — água" pedidos={d.agua} conteudo={etapa} vazio="Nada a pintar" /> : null}
        {tubos ? <ColunaFase titulo="🔴 Vermelho — esgoto" pedidos={d.esgoto} conteudo={etapa} vazio="Nada a pintar" /> : null}
        {pretas ? <ColunaFase titulo="⚫ Preta — conexões e válvulas" pedidos={d.preta} conteudo={etapa} maximo={pretas && !tubos ? 6 : 4} vazio="Nada a pintar" /> : null}
      </div>
    </Quadro>
  );
}
