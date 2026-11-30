import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Download } from "lucide-react";
import { Cartao, Titulo } from "@/components/ui";
import { dataHora } from "@/lib/formato";
import { importaPlanilhaEstoque } from "@/lib/planilha-estoque";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { ImportarPlanilha } from "./form";

export const metadata: Metadata = { title: "Importar planilha do estoque" };
export const dynamic = "force-dynamic";

type Resumo = { ajustes_entrada?: number; ajustes_saida?: number; sem_diferenca?: number; custos?: number; produtos_novos?: number };

export default async function ImportarEstoque() {
  const s = await exigirSessaoAtiva();
  if (!importaPlanilhaEstoque(s.papel)) redirect("/estoque");
  const supabase = await clienteServidor();
  const { data: historico } = await supabase
    .from("importacoes_estoque")
    .select("id, arquivo, resumo, criado_em")
    .order("id", { ascending: false })
    .limit(10);

  return (
    <>
      <Titulo voltar="/estoque">Importar planilha do estoque</Titulo>
      <div className="mb-5 space-y-2 text-sm text-texto-suave">
        <p>
          Suba a planilha com a <strong className="text-texto">contagem real</strong> do estoque. O sistema mostra o que muda e, quando
          você confirmar, faz os ajustes até o saldo bater com o que foi contado.
        </p>
        <p>
          Item com a quantidade em branco não é mexido. Para zerar um item, escreva <strong className="text-texto">0</strong>. Produto que
          não está na planilha continua como está.
        </p>
      </div>
      <a
        href="/estoque/importar/modelo"
        download
        className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-borda bg-superficie px-4 text-sm font-semibold hover:bg-superficie-2"
      >
        <Download className="size-4 text-marca" aria-hidden /> Baixar modelo com os produtos de hoje
      </a>
      <ImportarPlanilha />
      {historico?.length ? (
        <section className="mt-8">
          <h2 className="mb-3 text-[17px] font-semibold">Últimas importações</h2>
          <Cartao className="divide-y divide-borda">
            {historico.map((h) => {
              const r = (h.resumo ?? {}) as Resumo;
              return (
                <div key={h.id} className="px-4 py-3 text-sm">
                  <p className="font-medium">{h.arquivo}</p>
                  <p className="text-xs text-texto-suave">
                    {dataHora(h.criado_em)} · +{r.ajustes_entrada ?? 0} entradas · −{r.ajustes_saida ?? 0} saídas · {r.sem_diferenca ?? 0} já batiam
                    {r.custos ? ` · ${r.custos} custos` : ""}
                    {r.produtos_novos ? ` · ${r.produtos_novos} novos` : ""}
                  </p>
                </div>
              );
            })}
          </Cartao>
        </section>
      ) : null}
    </>
  );
}
