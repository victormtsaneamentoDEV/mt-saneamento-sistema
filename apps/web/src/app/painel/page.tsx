import type { Metadata } from "next";
import Link from "next/link";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { AREAS, Quadro, type Area } from "./componentes";

export const metadata: Metadata = { title: "Painéis para TV" };

const DETALHE: Record<Area, string> = {
  diretoria: "Visão geral",
  fabrica: "Tubos e tocos a fabricar",
  estoque: "Separar e paletizar",
  logistica: "Nota e envio",
  pintura: "Peças a pintar",
};

export default async function EscolherPainel() {
  const s = await exigirSessaoAtiva();
  const areas: Area[] = [...(["admin", "gerente", "leitura"].includes(s.papel) ? (["diretoria"] as Area[]) : []), "fabrica", "pintura", "estoque", "logistica"];
  return (
    <Quadro area="diretoria" titulo="Escolha o painel desta tela" >
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
        {areas.map((k) => {
          const a = AREAS[k];
          const Icone = a.icone;
          return (
            <Link
              key={k}
              href={a.href}
              className="rounded-[14px] border border-borda bg-superficie p-8 transition hover:-translate-y-0.5"
              style={{ borderTop: `4px solid ${a.cor}` }}
            >
              <span className="inline-flex size-16 items-center justify-center rounded-2xl" style={{ background: `${a.cor}26`, color: a.cor }}>
                <Icone className="size-9" aria-hidden />
              </span>
              <p className="mt-5 text-3xl font-bold">{a.nome}</p>
              <p className="mt-2 text-lg text-texto-suave">{DETALHE[k]}</p>
            </Link>
          );
        })}
      </div>
      <p className="text-lg text-texto-suave">Na TV: usuário &quot;Só leitura&quot; do setor, tela cheia (F11). Toque na logo para trocar.</p>
    </Quadro>
  );
}
