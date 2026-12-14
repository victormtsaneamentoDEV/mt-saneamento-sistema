import type { Metadata } from "next";
import { hojeCuiaba } from "@/lib/datas";
import { inteiro } from "@/lib/formato";
import { carregarLogistica, urgencia } from "@/lib/paineis";
import { NOME_ETAPA } from "@/lib/pedidos";
import { ColunaFase, DadosEnvio, Indicador, Indicadores, Quadro, SemPermissao } from "../componentes";

export const metadata: Metadata = { title: "Painel da Logística" };
export const dynamic = "force-dynamic";

/** Logística (Victor, 14/12/2026): emitir nota e enviar · vindo aí · enviados (7 dias). */
export default async function PainelLogistica() {
  const d = await carregarLogistica();
  if (!d) {
    return (
      <Quadro area="logistica" titulo="Nota e envio">
        <SemPermissao />
      </Quadro>
    );
  }
  const atrasados = d.paraEnviar.filter((p) => urgencia(p.prazo_entrega) === "atrasado").length;
  const semNota = d.paraEnviar.filter((p) => !p.nota_fiscal).length;
  const hoje = d.enviados.filter((p) => hojeCuiaba(new Date(p.atualizado_em)) === hojeCuiaba()).length;
  return (
    <Quadro area="logistica" titulo="Nota e envio">
      <Indicadores>
        <Indicador rotulo="Para enviar" valor={inteiro(d.paraEnviar.length)} />
        <Indicador rotulo="Sem nota" valor={inteiro(semNota)} tom={semNota > 0 ? "alerta" : "ok"} />
        <Indicador rotulo="Atrasados" valor={inteiro(atrasados)} tom={atrasados > 0 ? "perigo" : "ok"} />
        <Indicador rotulo="Enviados hoje" valor={inteiro(hoje)} tom="ok" />
      </Indicadores>
      <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[1.3fr_1fr_1fr]">
        <ColunaFase titulo="Emitir nota e enviar" pedidos={d.paraEnviar} conteudo={(p) => <DadosEnvio p={p} />} maximo={4} vazio="Nada para enviar" destaque />
        <ColunaFase
          titulo="Vindo aí"
          pedidos={d.emPreparo}
          conteudo={(p) => <p className="mt-2 text-lg font-semibold text-texto-suave">{NOME_ETAPA[p.etapa]}</p>}
          maximo={4}
          vazio="Nenhum"
        />
        <ColunaFase titulo="Enviados (7 dias)" pedidos={d.enviados} conteudo={(p) => <DadosEnvio p={p} />} maximo={4} vazio="Nenhum" />
      </div>
    </Quadro>
  );
}
