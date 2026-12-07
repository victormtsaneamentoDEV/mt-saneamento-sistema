import type { Metadata } from "next";
import { dataHora, inteiro } from "@/lib/formato";
import { carregarEstoque, urgencia } from "@/lib/paineis";
import { Bloco, ColunasPorPrazo, Indicador, Indicadores, ItensDoPedido, Quadro, SeloPrazo, SemPermissao, Vazio } from "../componentes";

export const metadata: Metadata = { title: "Painel do Estoque" };
export const dynamic = "force-dynamic";

export default async function PainelEstoque() {
  const d = await carregarEstoque();
  if (!d) {
    return (
      <Quadro area="estoque" titulo="Pedidos a separar e enviar">
        <SemPermissao />
      </Quadro>
    );
  }
  const atrasados = d.abertos.filter((p) => urgencia(p.prazo_entrega) === "atrasado").length;
  const breve = d.abertos.filter((p) => ["hoje", "semana"].includes(urgencia(p.prazo_entrega))).length;
  return (
    <Quadro area="estoque" titulo="Pedidos a separar e enviar" subtitulo="Prioridade pelo prazo de entrega · o mais cedo vem primeiro">
      <Indicadores>
        <Indicador rotulo="Pedidos a separar" valor={inteiro(d.abertos.length)} detalhe="em andamento (Vendido → Pago)" />
        <Indicador rotulo="Atrasados" valor={inteiro(atrasados)} tom={atrasados > 0 ? "perigo" : "ok"} detalhe={atrasados > 0 ? "prazo de entrega vencido" : "nenhum atraso"} />
        <Indicador rotulo="Vencem em até 3 dias" valor={inteiro(breve)} tom={breve > 0 ? "alerta" : "ok"} detalhe="separar primeiro" />
        <Indicador rotulo="Enviados (15 dias)" valor={inteiro(d.enviados.length)} tom="ok" detalhe="pedidos que já saíram" />
      </Indicadores>
      <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[1fr_380px]">
        <ColunasPorPrazo
          pedidos={d.abertos}
          vazio="Nenhum pedido para separar agora."
          maximo={3}
          conteudo={(p) => <ItensDoPedido itens={p.itens} maximo={3} mostrarSituacao />}
        />
        <div className="flex min-h-0 flex-col gap-4">
          {d.compras ? (
            <Bloco titulo="Compras chegando" extra={inteiro(d.compras.length)} className="flex-1">
              {d.compras.length === 0 ? (
                <Vazio>Nenhuma compra a caminho.</Vazio>
              ) : (
                <ul className="divide-y divide-borda">
                  {d.compras.slice(0, 6).map((c) => (
                    <li key={c.id} className="py-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="min-w-0 truncate text-lg font-bold">{c.fornecedor}</span>
                        <SeloPrazo prazo={c.previsao} />
                      </div>
                      <p className="num text-base text-texto-suave">
                        Pedido {c.numero} · {inteiro(c.itens)} {c.itens === 1 ? "item" : "itens"}
                      </p>
                    </li>
                  ))}
                  {d.compras.length > 6 ? <li className="pt-2 text-base font-semibold text-texto-suave">+ {d.compras.length - 6} compras</li> : null}
                </ul>
              )}
            </Bloco>
          ) : null}
          <Bloco titulo="Enviados nos últimos 15 dias" extra={inteiro(d.enviados.length)} className="flex-1">
            {d.enviados.length === 0 ? (
              <Vazio>Nenhum pedido enviado nos últimos 15 dias.</Vazio>
            ) : (
              <ul className="divide-y divide-borda">
                {d.enviados.slice(0, 6).map((p) => (
                  <li key={p.id} className="py-2.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="num text-lg font-bold">Pedido {p.numero}</span>
                      <span className="num text-base text-texto-suave">{dataHora(p.atualizado_em)}</span>
                    </div>
                    <p className="truncate text-base text-texto-suave">{p.cliente}</p>
                  </li>
                ))}
                {d.enviados.length > 6 ? <li className="pt-2 text-base font-semibold text-texto-suave">+ {d.enviados.length - 6} pedidos</li> : null}
              </ul>
            )}
          </Bloco>
        </div>
      </div>
    </Quadro>
  );
}
