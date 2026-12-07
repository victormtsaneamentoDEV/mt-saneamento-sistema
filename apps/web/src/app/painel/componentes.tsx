import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/components/ui";
import { dataLonga, hojeCuiaba } from "@/lib/datas";
import { qtd } from "@/lib/formato";
import { diasAte, urgencia, type ItemPainel, type Urgencia } from "@/lib/paineis";
import { NOME_ETAPA, type Etapa } from "@/lib/pedidos";
import { TelaTV } from "./tela-tv";

export function CabecalhoPainel({ titulo, subtitulo }: { titulo: string; subtitulo?: ReactNode }) {
  return (
    <header className="mb-6 flex items-center gap-5">
      <Link href="/painel" title="Trocar de painel" className="shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="MT Saneamento" className="logo-tema h-12 w-auto" />
      </Link>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-3xl font-bold tracking-tight">{titulo}</h1>
        {subtitulo ? <p className="truncate text-lg text-texto-suave">{subtitulo}</p> : null}
      </div>
      <div className="text-right">
        <TelaTV />
        <p className="text-sm text-texto-suave">{dataLonga(hojeCuiaba())}</p>
      </div>
    </header>
  );
}

export function Bloco({ titulo, extra, children, className }: { titulo: string; extra?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx("rounded-[10px] border border-borda bg-superficie", className)}>
      <div className="flex items-baseline justify-between gap-3 border-b border-borda px-5 py-3">
        <h2 className="text-xl font-bold">{titulo}</h2>
        {extra ? <span className="text-base text-texto-suave">{extra}</span> : null}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Numero({ rotulo, valor, detalhe, tom }: { rotulo: string; valor: string; detalhe?: ReactNode; tom?: "perigo" | "alerta" | "ok" }) {
  return (
    <div className="rounded-[10px] border border-borda bg-superficie px-5 py-4">
      <p className="text-base font-semibold text-texto-suave">{rotulo}</p>
      <p className={cx("num mt-1 text-4xl font-bold", tom === "perigo" && "text-perigo", tom === "alerta" && "text-alerta", tom === "ok" && "text-ok")}>{valor}</p>
      {detalhe ? <p className="mt-1 text-base text-texto-suave">{detalhe}</p> : null}
    </div>
  );
}

const COR_URGENCIA: Record<Urgencia, string> = {
  atrasado: "bg-perigo-fundo text-perigo",
  hoje: "bg-alerta-fundo text-alerta",
  semana: "bg-alerta-fundo text-alerta",
  normal: "bg-superficie-2 text-texto",
  "sem-prazo": "bg-neutro-fundo text-neutro",
};

/** Selo do prazo: "Atrasado 3 dias", "Hoje", "Em 2 dias", "12/12", "Sem prazo". */
export function SeloPrazo({ prazo }: { prazo: string | null }) {
  const u = urgencia(prazo);
  let texto = "Sem prazo";
  if (prazo) {
    const d = diasAte(prazo);
    const [, m, dia] = prazo.split("-");
    texto = d < 0 ? `Atrasado ${-d} ${d === -1 ? "dia" : "dias"}` : d === 0 ? "Entrega hoje" : d <= 3 ? `Em ${d} ${d === 1 ? "dia" : "dias"} (${dia}/${m})` : `${dia}/${m}`;
  }
  return <span className={cx("num inline-flex shrink-0 rounded-md px-2.5 py-1 text-base font-bold", COR_URGENCIA[u])}>{texto}</span>;
}

export function SeloEtapa({ etapa }: { etapa: Etapa }) {
  return <span className="inline-flex shrink-0 rounded-md bg-superficie-2 px-2.5 py-1 text-base font-semibold text-marca">{NOME_ETAPA[etapa]}</span>;
}

export function ListaItens({ itens, mostrarSituacao }: { itens: ItemPainel[]; mostrarSituacao?: boolean }) {
  return (
    <ul className="mt-3 divide-y divide-borda border-t border-borda">
      {itens.map((it, i) => (
        <li key={i} className="flex items-baseline gap-3 py-2 text-lg">
          <span className="num w-24 shrink-0 text-right font-bold">
            {qtd(it.quantidade)} <span className="text-sm font-semibold text-texto-suave">{it.unidade}</span>
          </span>
          <span className="min-w-0 flex-1">{it.descricao}</span>
          {mostrarSituacao ? <span className="shrink-0 text-sm font-semibold text-texto-suave">{SITUACAO[it.situacao]}</span> : null}
        </li>
      ))}
    </ul>
  );
}

const SITUACAO: Record<ItemPainel["situacao"], string> = {
  PENDENTE: "A definir",
  ESTOQUE: "Do estoque",
  ENCOMENDAR: "Encomendar",
  FABRICAR: "Fábrica",
};

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="py-10 text-center text-xl text-texto-suave">{children}</p>;
}

export function SemPermissao() {
  return (
    <Vazio>
      Este usuário não tem permissão para ver este painel. Entre com um usuário do setor (ou &quot;Só leitura&quot;).
    </Vazio>
  );
}
