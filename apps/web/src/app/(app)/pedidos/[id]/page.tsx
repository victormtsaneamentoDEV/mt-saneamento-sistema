import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, MessageSquare } from "lucide-react";
import { BotaoVoltar } from "@/components/botao-voltar";
import { numeroExibido } from "@mt-saneamento/regras";
import { Abas, Aviso, Cartao, cx } from "@/components/ui";
import { dataHora, moeda } from "@/lib/formato";
import { COR_ETAPA, NOME_ETAPA, NOME_SITUACAO, confereFinanceiro, conduzPedidos, vePagamentos } from "@/lib/pedidos";
import { lancaPagamento, veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { Comentar } from "./comentar";
import { DadosEntrega } from "./dados-entrega";
import { NotasDoPedido } from "./notas";
import { NotasSistema } from "./notas-sistema";
import { BarraAcao, ConferenciaFinanceiro, MaisAcoes, Progresso } from "./etapas";
import { ItensPedido } from "./itens";
import { Pagamentos } from "./pagamentos";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: `Pedido ${(await params).id}` };
}

export default async function Pedido({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ novo?: string; aba?: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const sp = await searchParams;
  const s = await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  const { data: p } = await supabase.from("pedidos").select("*").eq("id", id).maybeSingle();
  if (!p) notFound();

  const vePag = vePagamentos(s.papel);
  const [{ data: itens }, { data: reservas }, { data: eventos }, { data: pagamentos }, { data: perfis }, { data: orc }, { data: marcas }] = await Promise.all([
    supabase.from("pedido_itens").select("*").eq("pedido_id", id).order("ordem"),
    supabase.from("reservas").select("id, pedido_item_id, marca_id, quantidade, status, pedido_itens!inner(pedido_id)").eq("pedido_itens.pedido_id", id).in("status", ["ATIVA", "BAIXADA"]),
    supabase.from("pedido_eventos").select("*").eq("pedido_id", id).order("criado_em", { ascending: false }).limit(200),
    vePag ? supabase.from("pedido_pagamentos").select("*").eq("pedido_id", id).order("tipo").order("numero") : Promise.resolve({ data: null }),
    supabase.rpc("nomes_usuarios"),
    supabase.from("orcamentos").select("id, numero, numero_proposta").eq("id", p.orcamento_id).maybeSingle(),
    supabase.from("marcas").select("id, nome"),
  ]);
  const { data: notas } = await supabase.from("pedido_notas").select("*").eq("pedido_id", id).order("criado_em");
  const { data: notasSistema } = await supabase
    .from("notas_fiscais")
    .select("id, status, numero, serie, valor_total, emitida_em")
    .eq("pedido_id", id)
    .order("criado_em");
  // Avisos deste pedido viram "lidos" ao abrir.
  await supabase.from("notificacoes").update({ lida_em: new Date().toISOString() }).eq("usuario_id", s.usuarioId).eq("pedido_id", id).is("lida_em", null);

  const nomes = new Map((perfis ?? []).map((x) => [x.id, x.nome]));
  const nomeMarca = new Map((marcas ?? []).map((m) => [m.id, m.nome]));
  const reservasPorItem = new Map<number, Array<{ marca: string; quantidade: number; baixada: boolean }>>();
  for (const r of reservas ?? []) {
    const l = reservasPorItem.get(r.pedido_item_id) ?? [];
    l.push({ marca: nomeMarca.get(r.marca_id) ?? "?", quantidade: Number(r.quantidade), baixada: r.status === "BAIXADA" });
    reservasPorItem.set(r.pedido_item_id, l);
  }
  const conduz = conduzPedidos(s.papel);
  const mostraValor = veCusto(s.papel) || s.papel === "financeiro";
  const encerrado = p.etapa === "ENTREGUE" || p.etapa === "CANCELADO";
  const pendentes = (itens ?? []).filter((i) => i.situacao === "PENDENTE").length;
  const temFabricar = (itens ?? []).some((i) => i.situacao === "FABRICAR");
  const entradaRecebida = (pagamentos ?? []).some((x) => (x.tipo === "ENTRADA" || x.tipo === "A_VISTA") && x.recebido_em);

  const aba = (["itens", "pagamento", "entrega", "historico"] as const).find((x) => x === sp.aba) ?? "itens";
  const abas = [
    { chave: "itens", rotulo: "Itens", extra: pendentes ? String(pendentes) : null },
    ...(vePag ? [{ chave: "pagamento", rotulo: "Pagamento", extra: null }] : []),
    { chave: "entrega", rotulo: "Entrega", extra: null },
    { chave: "historico", rotulo: "Histórico", extra: null },
  ];

  return (
    <>
      <div className="mb-3 flex items-center gap-2">
        <BotaoVoltar href="/pedidos" rotulo="Voltar para pedidos" />
        <h1 className="flex-1 text-xl font-bold tracking-tight">Pedido {p.numero}</h1>
        <span className={cx("rounded-full px-2.5 py-1 text-xs font-semibold", COR_ETAPA[p.etapa])}>{NOME_ETAPA[p.etapa]}</span>
        <MaisAcoes pedidoId={p.id} etapa={p.etapa} podeConduzir={conduz} temFabricar={temFabricar} />
      </div>
      {sp.novo ? (
        <div className="mb-3">
          <Aviso tipo="ok">Venda registrada. Os itens que já existiam no estoque foram reservados; defina os demais abaixo.</Aviso>
        </div>
      ) : null}

      <Cartao className="mb-4 space-y-4 p-4">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xl font-bold leading-snug tracking-tight">{p.cliente_nome || "Sem cliente"}</p>
            <p className="mt-0.5 text-[13px] text-texto-suave">
              {nomes.get(p.vendedor_id)?.split(" ")[0] ?? "—"} · aberto em {dataHora(p.criado_em).slice(0, 5)}
              {p.prazo_entrega ? ` · entrega ${p.prazo_entrega.split("-").reverse().slice(0, 2).join("/")}` : ""}
            </p>
            {orc && veCusto(s.papel) ? (
              <Link href={`/orcamentos/${orc.id}`} className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-medium text-marca">
                <FileText className="size-3.5" aria-hidden /> Orçamento {numeroExibido(orc.numero, orc.numero_proposta)}
              </Link>
            ) : null}
          </div>
          {mostraValor ? <p className="num text-xl font-bold">{moeda(p.total)}</p> : null}
        </div>
        <Progresso etapa={p.etapa} temFabricar={temFabricar} />
        {p.destino ? <p className="text-[13px] text-texto-suave">Destino: <strong className="text-texto">{p.destino}</strong></p> : null}
        {p.etapa !== "CANCELADO" ? (
          <ConferenciaFinanceiro
            pedidoId={p.id}
            conferidoEm={p.financeiro_ok_em}
            conferidoPor={p.financeiro_ok_por ? (nomes.get(p.financeiro_ok_por) ?? null) : null}
            podeConferir={confereFinanceiro(s.papel)}
          />
        ) : null}
      </Cartao>

      <Abas
        rotulo="Seções do pedido"
        itens={abas.map((x) => ({
          href: `?aba=${x.chave}`,
          rotulo: x.rotulo,
          ativa: aba === x.chave,
          extra: x.extra ? <span className="rounded-full bg-alerta-fundo px-1.5 text-[11px] font-bold text-alerta">{x.extra}</span> : null,
        }))}
      />

      {aba === "itens" ? (
        <ItensPedido
          pedidoId={p.id}
          editavel={conduz && (p.etapa === "VENDIDO" || p.etapa === "CONFERENCIA")}
          itens={(itens ?? []).map((i) => ({
            id: i.id,
            descricao: i.descricao,
            quantidade: Number(i.quantidade),
            unidade: i.unidade,
            situacao: i.situacao,
            produtoId: i.produto_id,
            reservas: reservasPorItem.get(i.id) ?? [],
          }))}
        />
      ) : null}

      {aba === "pagamento" && vePag ? (
        <Pagamentos
          pedidoId={p.id}
          total={Number(p.total)}
          podeEditar={lancaPagamento(s.papel) && !encerrado}
          pagamentos={(pagamentos ?? []).map((x) => ({
            id: x.id,
            tipo: x.tipo as "A_VISTA" | "ENTRADA" | "PARCELA",
            numero: x.numero,
            valor: Number(x.valor),
            vencimento: x.vencimento,
            recebidoEm: x.recebido_em,
          }))}
        />
      ) : null}

      {aba === "entrega" ? (
        <DadosEntrega
          key={`${p.prazo_entrega}|${p.nota_fiscal}|${p.transportadora}|${p.codigo_rastreio}|${p.destino}`}
          pedidoId={p.id}
          podeEditar={conduz && p.etapa !== "CANCELADO"}
          prazo={p.prazo_entrega ?? ""}
          nf={p.nota_fiscal ?? ""}
          transportadora={p.transportadora ?? ""}
          rastreio={p.codigo_rastreio ?? ""}
          destino={p.destino ?? ""}
        />
      ) : null}
      {aba === "entrega" ? (
        <NotasSistema
          pedidoId={p.id}
          podeGerar={["admin", "gerente", "vendas", "estoque", "logistica"].includes(s.papel) && p.etapa !== "CANCELADO"}
          notas={(notasSistema ?? []).map((n) => ({ id: n.id, status: n.status, numero: n.numero, serie: n.serie, valor: Number(n.valor_total), emitidaEm: n.emitida_em }))}
        />
      ) : null}
      {aba === "entrega" ? (
        <NotasDoPedido
          pedidoId={p.id}
          podeAnexar={["admin", "gerente", "vendas", "estoque", "logistica"].includes(s.papel) && p.etapa !== "CANCELADO"}
          podeTirar={["admin", "gerente", "logistica"].includes(s.papel)}
          notas={(notas ?? []).map((n) => ({
            id: n.id,
            numero: n.numero,
            serie: n.serie,
            chave: n.chave,
            emitidaEm: n.emitida_em,
            valor: n.valor === null ? null : Number(n.valor),
            transportadora: n.transportadora,
            destinatario: n.destinatario_nome,
            temPdf: !!n.pdf_path,
          }))}
        />
      ) : null}

      {aba === "historico" ? (
        <>
          <div id="comentar">
            <Comentar pedidoId={p.id} />
          </div>
          <Cartao className="mt-3 divide-y divide-borda">
            {(eventos ?? []).map((e) => (
              <div key={e.id} className="flex gap-3 px-4 py-3">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-borda-forte" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-sm">
                    {e.tipo === "ETAPA" && e.para ? (
                      <>
                        <span className={cx("mr-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold", COR_ETAPA[e.para])}>{NOME_ETAPA[e.para]}</span>
                        {e.texto && e.texto !== `→ ${e.para}` ? e.texto : null}
                      </>
                    ) : e.tipo === "COMENTARIO" ? (
                      <span className="inline-flex items-start gap-1.5">
                        <MessageSquare className="mt-0.5 size-4 shrink-0 text-texto-suave" aria-label="Comentário" />
                        {e.texto}
                      </span>
                    ) : (
                      e.texto?.replace(/→ (PENDENTE|ESTOQUE|ENCOMENDAR|FABRICAR)\b/, (_, x: keyof typeof NOME_SITUACAO) => `→ ${NOME_SITUACAO[x]}`)
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-texto-suave">
                    {dataHora(e.criado_em)}
                    {e.usuario_id ? ` · ${nomes.get(e.usuario_id) ?? ""}` : ""}
                  </p>
                </div>
              </div>
            ))}
          </Cartao>
        </>
      ) : null}

      <BarraAcao
        pedidoId={p.id}
        etapa={p.etapa}
        papel={s.papel}
        temFabricar={temFabricar}
        pendentes={pendentes}
        entradaRecebida={entradaRecebida}
        nf={p.nota_fiscal ?? ""}
        transportadora={p.transportadora ?? ""}
        rastreio={p.codigo_rastreio ?? ""}
        destino={p.destino ?? ""}
      />
    </>
  );
}
