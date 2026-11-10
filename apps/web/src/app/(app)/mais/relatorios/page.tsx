import type { Metadata } from "next";
import { Titulo } from "@/components/ui";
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
  return (
    <>
      <Titulo voltar="/mais">Relatórios</Titulo>
      <p className="mb-4 text-sm text-texto-suave">Escolha o relatório e baixe em PDF (para imprimir ou enviar) ou Excel (para mexer nos números).</p>
      <div className="space-y-3">
        {lista.map((r) => (
          <CartaoRelatorio
            key={r.tipo}
            tipo={r.tipo}
            titulo={r.titulo}
            descricao={r.descricao}
            categorias={categorias ?? []}
            inventarios={(inventarios ?? []).map((i) => ({ id: i.id, titulo: `${i.titulo}${i.status === "FINALIZADO" ? "" : " (em andamento)"}` }))}
          />
        ))}
      </div>
    </>
  );
}
