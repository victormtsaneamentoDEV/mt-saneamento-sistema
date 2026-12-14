import type { Metadata } from "next";
import { ETAPAS_ABERTAS } from "@/lib/paineis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { Aviso, Painel, Pilula, Titulo } from "@/components/ui";
import { ItemFabrica, type Tubo } from "./item";

export const metadata: Metadata = { title: "Fábrica" };
export const dynamic = "force-dynamic";

const ABAS = { fazer: "A fazer", fazendo: "Fazendo", prontos: "Prontos" } as const;
type Aba = keyof typeof ABAS;

export default async function Fabrica({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const s = await exigirSessaoAtiva();
  const aba: Aba = ((await searchParams).aba as Aba) in ABAS ? ((await searchParams).aba as Aba) : "fazer";
  const sb = await clienteServidor();
  const pode = ["admin", "gerente", "fabrica"].includes(s.papel);

  const { data: peds } = await sb
    .from("pedidos")
    .select("id, numero, cliente_nome, etapa, prazo_entrega, pedido_itens(id, ordem, descricao, unidade, quantidade, situacao, fab_status, fab_pronto)")
    .in("etapa", [...ETAPAS_ABERTAS])
    .order("prazo_entrega", { ascending: true, nullsFirst: false });

  const filtro = (st: string | null) => (aba === "fazer" ? !st : aba === "fazendo" ? st === "FAZENDO" : st === "PRONTO");
  const pedidos = (peds ?? [])
    .map((p) => ({ ...p, itens: (p.pedido_itens ?? []).filter((i) => i.situacao === "FABRICAR" && filtro(i.fab_status)).sort((a, b) => a.ordem - b.ordem) }))
    .filter((p) => p.itens.length > 0);
  const contagem = (k: Aba) =>
    (peds ?? []).reduce((n, p) => n + (p.pedido_itens ?? []).filter((i) => i.situacao === "FABRICAR" && (k === "fazer" ? !i.fab_status : k === "fazendo" ? i.fab_status === "FAZENDO" : i.fab_status === "PRONTO")).length, 0);

  // Tubos ponta e bolsa K9 (em metros) para a baixa.
  const { data: tubosBrutos } = pode
    ? await sb
        .from("produtos")
        .select("id, codigo, descricao, dn, saldos_marca(saldo, marca_id, marcas(nome))")
        .eq("unidade", "M")
        .eq("ativo", true)
        .ilike("descricao", "TUBO PONTA E BOLSA%")
        .order("dn")
    : { data: [] };
  const tubos: Tubo[] = (tubosBrutos ?? []).map((t) => ({
    id: t.id,
    descricao: t.descricao,
    dn: t.dn,
    marcas: (t.saldos_marca ?? [])
      .filter((m) => Number(m.saldo) > 0 && m.marca_id != null)
      .map((m) => ({ id: m.marca_id as number, nome: (m.marcas as unknown as { nome: string } | null)?.nome ?? "", saldo: Number(m.saldo) })),
  }));

  return (
    <div>
      <Titulo>Fábrica</Titulo>
      <div className="mb-4 flex flex-wrap gap-2">
        {(Object.keys(ABAS) as Aba[]).map((k) => (
          <Pilula key={k} href={`/fabrica?aba=${k}`} ativa={aba === k}>
            {ABAS[k]} ({contagem(k)})
          </Pilula>
        ))}
      </div>
      {!pedidos.length ? <Aviso>Nada aqui agora.</Aviso> : null}
      <div className="space-y-4">
        {pedidos.map((p) => (
          <Painel
            key={p.id}
            titulo={`Pedido ${p.numero} · ${p.cliente_nome ?? ""}`}
            extra={p.prazo_entrega ? `Entrega ${p.prazo_entrega.split("-").reverse().join("/")}` : "Sem prazo"}
          >
            <ul className="divide-y divide-borda">
              {p.itens.map((i) => (
                <ItemFabrica key={i.id} item={i} tubos={tubos} pode={pode} />
              ))}
            </ul>
          </Painel>
        ))}
      </div>
    </div>
  );
}
