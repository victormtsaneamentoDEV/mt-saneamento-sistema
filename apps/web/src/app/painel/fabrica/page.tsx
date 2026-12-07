import type { Metadata } from "next";
import { inteiro } from "@/lib/formato";
import { carregarFabrica } from "@/lib/paineis";
import { Bloco, CabecalhoPainel, ListaItens, Numero, SeloEtapa, SeloPrazo, SemPermissao, Vazio } from "../componentes";

export const metadata: Metadata = { title: "Painel da Fábrica" };
export const dynamic = "force-dynamic";

export default async function PainelFabrica() {
  const d = await carregarFabrica();
  return (
    <>
      <CabecalhoPainel titulo="Fábrica — tubos a fabricar" subtitulo="Pedidos em andamento com itens da fábrica · prazo mais cedo primeiro" />
      {!d ? (
        <SemPermissao />
      ) : (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <Numero rotulo="Pedidos com itens da fábrica" valor={inteiro(d.pedidos.length)} />
            <Numero rotulo="Peças a fabricar" valor={inteiro(d.totalPecas)} />
            <Numero rotulo="Atrasados" valor={inteiro(d.atrasados)} tom={d.atrasados > 0 ? "perigo" : "ok"} />
          </div>
          {d.pedidos.length === 0 ? (
            <Bloco titulo="Fila da fábrica">
              <Vazio>Nenhum pedido com tubo a fabricar agora.</Vazio>
            </Bloco>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {d.pedidos.map((p) => (
                <section key={p.id} className="rounded-[10px] border border-borda bg-superficie p-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="num text-2xl font-bold">Pedido {p.numero}</span>
                    <SeloPrazo prazo={p.prazo_entrega} />
                    <SeloEtapa etapa={p.etapa} />
                  </div>
                  <p className="mt-1 truncate text-lg text-texto-suave">{p.cliente}</p>
                  <ListaItens itens={p.itens} />
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
