import type { Metadata } from "next";
import { inteiro } from "@/lib/formato";
import { carregarFabrica, urgencia } from "@/lib/paineis";
import { ColunasPorPrazo, Indicador, Indicadores, ItensDoPedido, Quadro, SemPermissao } from "../componentes";

export const metadata: Metadata = { title: "Painel da Fábrica" };
export const dynamic = "force-dynamic";

export default async function PainelFabrica() {
  const d = await carregarFabrica();
  if (!d) {
    return (
      <Quadro area="fabrica" titulo="Tubos e tocos a fabricar">
        <SemPermissao />
      </Quadro>
    );
  }
  const breve = d.pedidos.filter((p) => ["hoje", "semana"].includes(urgencia(p.prazo_entrega))).length;
  const proximo = d.pedidos[0];
  return (
    <Quadro area="fabrica" titulo="Tubos e tocos a fabricar">
      <Indicadores>
        <Indicador rotulo="Pedidos na fábrica" valor={inteiro(d.pedidos.length)} />
        <Indicador rotulo="Peças a fabricar" valor={inteiro(d.totalPecas)} />
        <Indicador rotulo="Atrasados" valor={inteiro(d.atrasados)} tom={d.atrasados > 0 ? "perigo" : "ok"} />
        <Indicador
          rotulo="Vencem em até 3 dias"
          valor={inteiro(breve)}
          tom={breve > 0 ? "alerta" : "ok"}
          detalhe={proximo ? `Próximo: pedido ${proximo.numero}` : "sem pedidos na fila"}
        />
      </Indicadores>
      <ColunasPorPrazo
        pedidos={d.pedidos}
        vazio="Nenhum tubo a fabricar agora."
        conteudo={(p) => <ItensDoPedido itens={p.itens} maximo={5} />}
      />
    </Quadro>
  );
}
