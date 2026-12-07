import type { Metadata } from "next";
import Link from "next/link";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { AREAS, Quadro, type Area } from "./componentes";

export const metadata: Metadata = { title: "Painéis para TV" };

const DETALHE: Record<Area, string> = {
  diretoria: "Como está cada área, vendas do mês, fluxo dos pedidos e estoque",
  fabrica: "Pedidos com tubos e tocos a fabricar, separados pelo prazo de entrega",
  estoque: "Pedidos a separar pelo prazo, compras chegando e o que já foi enviado",
};

export default async function EscolherPainel() {
  const s = await exigirSessaoAtiva();
  const areas: Area[] = [...(["admin", "gerente", "leitura"].includes(s.papel) ? (["diretoria"] as Area[]) : []), "fabrica", "estoque"];
  return (
    <Quadro area="diretoria" titulo="Escolha o painel desta tela" subtitulo="Todos seguem o mesmo padrão e atualizam sozinhos a cada minuto.">
      <div className="grid gap-5 md:grid-cols-3">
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
      <p className="text-lg text-texto-suave">
        Na TV: entre com um usuário &quot;Só leitura&quot; do setor, abra o painel e deixe o navegador em tela cheia (F11). Toque na
        logo para voltar a esta escolha.
      </p>
    </Quadro>
  );
}
