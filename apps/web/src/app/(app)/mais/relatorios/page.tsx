import type { Metadata } from "next";
import { Painel, Titulo } from "@/components/ui";
import { podeRelatorio, RELATORIOS } from "@/lib/relatorios/dados";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { CartaoRelatorio } from "./cartao";

export const metadata: Metadata = { title: "Relatórios" };
export const dynamic = "force-dynamic";

export default async function Relatorios() {
  const s = await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  const [{ data: categorias }, { data: inventarios }] = await Promise.all([
    supabase.from("categorias").select("id, nome").order("nome"),
    supabase.from("inventarios").select("id, titulo, status, criado_em").order("criado_em", { ascending: false }).limit(30),
  ]);
  const lista = RELATORIOS.filter((r) => podeRelatorio(r.tipo, s.papel));
  const grupos = [...new Set(lista.map((r) => r.grupo))];
  const invs = (inventarios ?? []).map((i) => ({ id: i.id, titulo: `${i.titulo}${i.status === "FINALIZADO" ? "" : " (em andamento)"}` }));
  return (
    <>
      <Titulo voltar="/mais">Relatórios</Titulo>
      <div className="space-y-4">
        {grupos.map((g) => (
          <Painel key={g} titulo={g}>
            <div className="divide-y divide-borda">
              {lista
                .filter((r) => r.grupo === g)
                .map((r) => (
                  <CartaoRelatorio key={r.tipo} tipo={r.tipo} titulo={r.titulo} descricao={r.descricao} categorias={categorias ?? []} inventarios={invs} />
                ))}
            </div>
          </Painel>
        ))}
      </div>
    </>
  );
}
