import type { Metadata } from "next";
import { dataHora, inteiro } from "@/lib/formato";
import { carregarEstoque, urgencia } from "@/lib/paineis";
import { Bloco, CabecalhoPainel, ListaItens, Numero, SeloEtapa, SeloPrazo, SemPermissao, Vazio } from "../componentes";

export const metadata: Metadata = { title: "Painel do Estoque" };
export const dynamic = "force-dynamic";

export default async function PainelEstoque() {
  const d = await carregarEstoque();
  if (!d) {
    return (
      <>
        <CabecalhoPainel titulo="Estoque — pedidos" />
        <SemPermissao />
      </>
    );
  }
  const atrasados = d.abertos.filter((p) => urgencia(p.prazo_entrega) === "atrasado").length;
  const ate3 = d.abertos.filter((p) => ["hoje", "semana"].includes(urgencia(p.prazo_entrega))).length;
  return (
    <>
      <CabecalhoPainel titulo="Estoque — pedidos" subtitulo="Prioridade pelo prazo de entrega (mais cedo primeiro)" />
      <div className="mb-5 grid gap-4 sm:grid-cols-4">
        <Numero rotulo="Pedidos em andamento" valor={inteiro(d.abertos.length)} />
        <Numero rotulo="Atrasados" valor={inteiro(atrasados)} tom={atrasados > 0 ? "perigo" : "ok"} />
        <Numero rotulo="Vencem em até 3 dias" valor={inteiro(ate3)} tom={ate3 > 0 ? "alerta" : undefined} />
        <Numero rotulo="Enviados (15 dias)" valor={inteiro(d.enviados.length)} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[2fr_1fr]">
        <Bloco titulo="Fila de pedidos" extra={`${inteiro(d.abertos.length)} em andamento`}>
          {d.abertos.length === 0 ? (
            <Vazio>Nenhum pedido em andamento.</Vazio>
          ) : (
            <ol className="space-y-4">
              {d.abertos.map((p, i) => (
                <li key={p.id} className="rounded-[10px] border border-borda bg-fundo p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="num inline-flex size-9 items-center justify-center rounded-full bg-epoxi text-lg font-bold text-white">{i + 1}</span>
                    <span className="num text-2xl font-bold">Pedido {p.numero}</span>
                    <SeloPrazo prazo={p.prazo_entrega} />
                    <SeloEtapa etapa={p.etapa} />
                  </div>
                  <p className="mt-1 truncate text-lg text-texto-suave">{p.cliente}</p>
                  <ListaItens itens={p.itens} mostrarSituacao />
                </li>
              ))}
            </ol>
          )}
        </Bloco>
        <div className="space-y-5">
          {d.compras ? (
            <Bloco titulo="Compras chegando" extra={inteiro(d.compras.length)}>
              {d.compras.length === 0 ? (
                <Vazio>Nenhuma compra a caminho.</Vazio>
              ) : (
                <ul className="divide-y divide-borda">
                  {d.compras.map((c) => (
                    <li key={c.id} className="py-2.5 text-lg">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="font-bold">
                          {c.fornecedor} <span className="num font-semibold text-texto-suave">{c.numero}</span>
                        </span>
                        <SeloPrazo prazo={c.previsao} />
                      </div>
                      <p className="text-base text-texto-suave">{inteiro(c.itens)} itens</p>
                    </li>
                  ))}
                </ul>
              )}
            </Bloco>
          ) : null}
          <Bloco titulo="Enviados nos últimos 15 dias" extra={inteiro(d.enviados.length)}>
            {d.enviados.length === 0 ? (
              <Vazio>Nenhum pedido enviado nos últimos 15 dias.</Vazio>
            ) : (
              <ul className="divide-y divide-borda">
                {d.enviados.map((p) => (
                  <li key={p.id} className="py-2.5 text-lg">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="num font-bold">Pedido {p.numero}</span>
                      <SeloEtapa etapa={p.etapa} />
                    </div>
                    <p className="truncate text-base text-texto-suave">
                      {p.cliente} · {dataHora(p.atualizado_em)} · {inteiro(p.itens.length)} itens
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Bloco>
        </div>
      </div>
    </>
  );
}
