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
      {/* Abertura do app instalado: logo da MT na tela azul por menos de 1 segundo (só no app instalado; CSS em globals.css). */}
      <div className="abertura" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="" className="logo-entra h-16 w-auto brightness-0 invert" />
      </div>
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
