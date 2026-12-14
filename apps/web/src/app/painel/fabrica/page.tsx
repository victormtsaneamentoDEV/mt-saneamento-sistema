import type { Metadata } from "next";
import { inteiro } from "@/lib/formato";
import { carregarFabrica } from "@/lib/paineis";
import { ColunaFase, Indicador, Indicadores, ItensDoPedido, Quadro, SemPermissao } from "../componentes";

export const metadata: Metadata = { title: "Painel da Fábrica" };
export const dynamic = "force-dynamic";

/** Fábrica (Victor, 14/12/2026): as fases que o Taigner marca na tela /fabrica. */
export default async function PainelFabrica() {
  const d = await carregarFabrica();
  if (!d) {
    return (
      <Quadro area="fabrica" titulo="Fábrica">
        <SemPermissao />
      </Quadro>
    );
  }
  const pecas = (l: typeof d.aFazer) => l.reduce((s, p) => s + p.itens.length, 0);
  return (
    <Quadro area="fabrica" titulo="Fábrica">
      <Indicadores>
        <Indicador rotulo="Itens a fazer" valor={inteiro(pecas(d.aFazer))} />
        <Indicador rotulo="Fazendo" valor={inteiro(pecas(d.fazendo))} />
        <Indicador rotulo="Prontos" valor={inteiro(pecas(d.prontos))} tom="ok" />
        <Indicador rotulo="Atrasados" valor={inteiro(d.atrasados)} tom={d.atrasados > 0 ? "perigo" : "ok"} />
      </Indicadores>
      <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[1.3fr_1fr_1fr]">
        <ColunaFase titulo="A fazer" pedidos={d.aFazer} conteudo={(p) => <ItensDoPedido itens={p.itens} maximo={4} />} vazio="Nada a fazer" destaque />
        <ColunaFase titulo="Fazendo" pedidos={d.fazendo} conteudo={(p) => <ItensDoPedido itens={p.itens} maximo={4} />} vazio="Nenhum" />
        <ColunaFase titulo="Prontos" pedidos={d.prontos} conteudo={(p) => <ItensDoPedido itens={p.itens} maximo={3} />} vazio="Nenhum" />
      </div>
    </Quadro>
  );
}
