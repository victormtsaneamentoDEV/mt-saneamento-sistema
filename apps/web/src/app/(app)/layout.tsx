import { BarraTopo, Navegacao } from "@/components/navegacao";
import { SincronizadorOffline } from "@/components/offline";
import { lancaEstoque, NOME_PAPEL, veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export default async function LayoutApp({
  children,
}: {
  children: React.ReactNode;
}) {
  const s = await exigirSessaoAtiva();
  const { count } = await (await clienteServidor())
    .from("notificacoes")
    .select("id", { count: "exact", head: true })
    .eq("usuario_id", s.usuarioId)
    .is("lida_em", null);
  return (
    <div className="md:flex">
      <Navegacao
        veOrcamentos={veCusto(s.papel)}
        avisos={count ?? 0}
        nome={s.nome}
        papel={NOME_PAPEL[s.papel]}
      />
      <div className="min-w-0 flex-1">
        <BarraTopo nome={s.nome} avisos={count ?? 0} />
        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-4 md:px-8 md:pb-10 md:pt-8">
          <SincronizadorOffline
            usuarioId={s.usuarioId}
            lanca={lancaEstoque(s.papel)}
          />
          {children}
        </main>
      </div>
    </div>
  );
}
