import { Navegacao } from "@/components/navegacao";
import { SincronizadorOffline } from "@/components/offline";
import { lancaEstoque, veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const s = await exigirSessaoAtiva();
  const { count } = await (await clienteServidor())
    .from("notificacoes")
    .select("id", { count: "exact", head: true })
    .eq("usuario_id", s.usuarioId)
    .is("lida_em", null);
  return (
    <div className="md:flex">
      <Navegacao veOrcamentos={veCusto(s.papel)} avisos={count ?? 0} />
      <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-5 md:px-8 md:pb-10 md:pt-8">
        <SincronizadorOffline usuarioId={s.usuarioId} lanca={lancaEstoque(s.papel)} />
        {children}
      </main>
    </div>
  );
}
