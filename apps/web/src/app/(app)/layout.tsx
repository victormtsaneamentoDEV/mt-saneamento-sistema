import { Suspense } from "react";
import { BarraProgresso } from "@/components/barra-progresso";
import { MemoriaNavegacao } from "@/components/memoria-navegacao";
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
    <div>
      {/* Abertura do app instalado: logo da MT na tela azul por menos de 1 segundo (só no app instalado; CSS em globals.css). */}
      <div className="abertura" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="" className="logo-entra h-16 w-auto brightness-0 invert" />
      </div>
      <Suspense>
        <BarraProgresso />
        <MemoriaNavegacao />
      </Suspense>
      {/* A barra de baixo vem antes no HTML (os testes e2e contam com essa ordem do menu "Principal"). */}
      <Navegacao veOrcamentos={veCusto(s.papel)} avisos={s.avisos} veFabrica={["admin", "gerente", "fabrica"].includes(s.papel)} />
      <div className="min-w-0">
        <BarraTopo nome={s.nome} avisos={s.avisos} papel={NOME_PAPEL[s.papel]} veOrcamentos={veCusto(s.papel)} veFabrica={["admin", "gerente", "fabrica"].includes(s.papel)} />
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
