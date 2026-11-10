import type { Metadata } from "next";
import { Cartao, Titulo } from "@/components/ui";
import { secoesPara, type SecaoGuia } from "@/lib/guia";
import { NOME_PAPEL } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";

export const metadata: Metadata = { title: "Guia rápido" };

function Secao({ s, aberta }: { s: SecaoGuia; aberta?: boolean }) {
  return (
    <details open={aberta} className="group">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-semibold">
        {s.titulo}
        <span className="text-texto-suave transition group-open:rotate-90" aria-hidden>
          ›
        </span>
      </summary>
      <ol className="list-decimal space-y-2 pb-4 pl-9 pr-4 text-sm">
        {s.passos.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ol>
    </details>
  );
}

export default async function Ajuda() {
  const s = await exigirSessaoAtiva();
  const { minhas, outras } = secoesPara(s.papel);
  return (
    <>
      <Titulo voltar="/mais">Guia rápido</Titulo>
      <p className="mb-3 text-sm text-texto-suave">Para você ({NOME_PAPEL[s.papel]}):</p>
      <Cartao className="divide-y divide-borda">
        {minhas.map((x, i) => (
          <Secao key={x.id} s={x} aberta={i === 1 || minhas.length === 1} />
        ))}
      </Cartao>
      {outras.length ? (
        <>
          <p className="mb-3 mt-6 text-sm text-texto-suave">Outras funções:</p>
          <Cartao className="divide-y divide-borda">
            {outras.map((x) => (
              <Secao key={x.id} s={x} />
            ))}
          </Cartao>
        </>
      ) : null}
    </>
  );
}
