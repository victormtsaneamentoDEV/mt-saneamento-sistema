import Link from "next/link";
import { ArrowDownToLine, Boxes, ArrowUpFromLine, ChevronRight, ClipboardList, Layers, Plus, Search, Wallet } from "lucide-react";
import { Cartao, cx } from "@/components/ui";
import { lancaEstoque, type Papel } from "@/lib/papeis";
import { clienteServidor } from "@/lib/supabase/servidor";

const TOM: Record<string, { ponto: string; selo: string }> = {
  perigo: { ponto: "bg-perigo", selo: "bg-perigo-fundo text-perigo" },
  alerta: { ponto: "bg-[#c27c0e]", selo: "bg-alerta-fundo text-alerta" },
  ok: { ponto: "bg-ok", selo: "bg-ok-fundo text-ok" },
  marca: { ponto: "bg-marca", selo: "bg-marca-suave text-marca" },
};

function saudacao(): string {
  const h = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Cuiaba", hour: "numeric", hour12: false }).format(new Date()));
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

const HOJE = () =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", weekday: "long", day: "numeric", month: "long" })
    .format(new Date())
    .replace(/^./, (c) => c.toUpperCase());

/** Topo do Início: saudação, ações rápidas do papel e "Sua vez" (o que está esperando a pessoa). */
export async function InicioTopo({ nome, papel }: { nome: string; papel: Papel }) {
  const supabase = await clienteServidor();
  const { data } = await supabase.rpc("minhas_pendencias");
  const pend = data ?? [];
  const vende = ["admin", "gerente", "vendas"].includes(papel);
  const estoque = lancaEstoque(papel) && papel !== "admin" && papel !== "gerente";

  return (
    <div className="mb-8 space-y-5">
      <div>
        <p className="text-sm text-texto-suave">{HOJE()}</p>
        <h1 className="text-2xl font-bold tracking-tight">
          {saudacao()}, {nome.split(" ")[0]}
        </h1>
      </div>

      <Link
        href="/busca"
        className="flex min-h-12 items-center gap-3 rounded-xl border border-borda bg-superficie px-3 text-[15px] text-texto-suave hover:border-borda-forte md:hidden"
      >
        <Search className="size-5" aria-hidden /> Buscar produto, orçamento, cliente…
      </Link>

      {estoque ? (
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
          <Link href="/estoque/lancar?tipo=ENTRADA" className="flex h-24 flex-col items-start justify-center gap-1.5 rounded-2xl bg-ok px-4 text-white">
            <ArrowDownToLine className="size-6" aria-hidden />
            <span className="text-[17px] font-bold">Entrada</span>
          </Link>
          <Link href="/estoque/lancar?tipo=SAIDA" className="flex h-24 flex-col items-start justify-center gap-1.5 rounded-2xl bg-marca px-4 text-sobre-marca">
            <ArrowUpFromLine className="size-6" aria-hidden />
            <span className="text-[17px] font-bold">Saída</span>
          </Link>
          <Link href="/estoque" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-borda-forte bg-superficie px-3 text-sm font-semibold">
            <Search className="size-5" aria-hidden /> Consultar estoque
          </Link>
          <Link href="/estoque/lote" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-borda-forte bg-superficie px-3 text-sm font-semibold">
            <Layers className="size-5" aria-hidden /> Em lote
          </Link>
        </div>
      ) : vende ? (
        <div className="grid grid-cols-2 gap-2.5 md:max-w-md">
          <Link href="/orcamentos/novo" className="inline-flex min-h-[3.25rem] items-center justify-center gap-2 rounded-xl bg-marca px-3 text-[15px] font-semibold text-sobre-marca hover:bg-marca-forte">
            <Plus className="size-5" aria-hidden /> Novo orçamento
          </Link>
          <Link href="/estoque" className="inline-flex min-h-[3.25rem] items-center justify-center gap-2 rounded-xl border border-borda-forte bg-superficie px-3 text-[15px] font-semibold">
            <Boxes className="size-5" aria-hidden /> Ver estoque
          </Link>
        </div>
      ) : papel === "financeiro" ? (
        <div className="grid grid-cols-2 gap-2.5 md:max-w-md">
          <Link href="/mais/relatorios" className="inline-flex min-h-[3.25rem] items-center justify-center gap-2 rounded-xl bg-marca px-3 text-[15px] font-semibold text-sobre-marca">
            <Wallet className="size-5" aria-hidden /> Contas a receber
          </Link>
          <Link href="/pedidos" className="inline-flex min-h-[3.25rem] items-center justify-center gap-2 rounded-xl border border-borda-forte bg-superficie px-3 text-[15px] font-semibold">
            <ClipboardList className="size-5" aria-hidden /> Pedidos
          </Link>
        </div>
      ) : null}

      {papel !== "leitura" ? (
        <section aria-labelledby="sua-vez">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 id="sua-vez" className="text-[17px] font-bold">
              Sua vez
            </h2>
            <span className="text-sm text-texto-suave">
              {pend.length ? `${pend.length} ${pend.length === 1 ? "pendência" : "pendências"}` : ""}
            </span>
          </div>
          <Cartao className="divide-y divide-borda overflow-hidden">
            {pend.length ? (
              pend.map((x, i) => {
                const t = TOM[x.tom] ?? TOM.marca!;
                return (
                  <Link key={i} href={x.href} className="flex items-start gap-3 px-4 py-3.5 hover:bg-superficie-2">
                    <span className={cx("mt-2 size-2 shrink-0 rounded-full", t.ponto)} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold">{x.titulo}</span>
                      <span className="block text-[13px] text-texto-suave">{x.detalhe}</span>
                    </span>
                    <span className={cx("mt-0.5 shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold", t.selo)}>{x.rotulo}</span>
                    <ChevronRight className="mt-1 size-4 shrink-0 text-texto-suave" aria-hidden />
                  </Link>
                );
              })
            ) : (
              <p className="px-4 py-6 text-center text-sm text-texto-suave">Nada esperando por você agora. ✓</p>
            )}
          </Cartao>
        </section>
      ) : null}
    </div>
  );
}
