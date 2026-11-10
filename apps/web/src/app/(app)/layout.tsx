import { Suspense } from "react";
import { BarraProgresso } from "@/components/barra-progresso";
import { BarraTopo, Navegacao } from "@/components/navegacao";
import { SincronizadorOffline } from "@/components/offline";
import { lancaEstoque, NOME_PAPEL, veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";

export default async function LayoutApp({
  children,
}: {
  children: React.ReactNode;
}) {
  const s = await exigirSessaoAtiva();
  return (
    <div className="md:flex">
      <Suspense>
        <BarraProgresso />
      </Suspense>
      <Navegacao
        veOrcamentos={veCusto(s.papel)}
        avisos={s.avisos}
        nome={s.nome}
        papel={NOME_PAPEL[s.papel]}
      />
      <div className="min-w-0 flex-1">
        <BarraTopo nome={s.nome} avisos={s.avisos} />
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
