"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { cx } from "@/components/ui";

export interface Pendencia {
  titulo: string;
  detalhe: string;
  rotulo: string;
  href: string;
  ponto: string;
  selo: string;
}

const CHAVE = "sua-vez-vistos";
/** Com o Início aberto, procura pendências novas a cada minuto (só com a aba visível). */
const INTERVALO_MS = 60_000;

const id = (p: Pendencia) => `${p.href}|${p.titulo}|${p.rotulo}`;

function lerVistos(): Set<string> | null {
  try {
    const v = localStorage.getItem(CHAVE);
    return v ? new Set(JSON.parse(v) as string[]) : null;
  } catch {
    return null;
  }
}

/**
 * Lista "Sua vez" com movimento (estilo "animated list" da Magic UI): os itens entram em sequência e o que
 * apareceu desde a última visita desliza de cima e pisca de leve. Na primeira visita nada é marcado como novo.
 */
export function SuaVezLista({ itens }: { itens: Pendencia[] }) {
  const router = useRouter();
  const [novos, setNovos] = useState<Set<string>>(new Set());

  // Descobre o que é novo comparando com o que a pessoa já viu neste aparelho.
  useEffect(() => {
    const vistos = lerVistos();
    const atuais = itens.map(id);
    if (vistos) setNovos(new Set(atuais.filter((k) => !vistos.has(k))));
    try {
      localStorage.setItem(CHAVE, JSON.stringify(atuais));
    } catch {
      /* sem armazenamento: só não marca novos */
    }
  }, [itens]);

  // Atualiza sozinho para o aviso novo aparecer sem precisar recarregar.
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, INTERVALO_MS);
    return () => clearInterval(t);
  }, [router]);

  if (!itens.length) return <p className="px-4 py-6 text-center text-sm text-texto-suave">Nada esperando por você agora. ✓</p>;

  return itens.map((x, i) => {
    const k = id(x);
    const novo = novos.has(k);
    return (
      <Link
        key={k}
        href={x.href}
        className={cx("flex items-start gap-3 px-4 py-3.5 hover:bg-superficie-2", novo ? "item-novo" : "item-entra")}
        style={novo ? undefined : { animationDelay: `${Math.min(i, 8) * 55}ms` }}
      >
        <span className={cx("mt-2 size-2 shrink-0 rounded-full", x.ponto)} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-[15px] font-semibold">{x.titulo}</span>
            {novo ? (
              <span className="shrink-0 rounded-full bg-marca px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide text-sobre-marca">
                novo
              </span>
            ) : null}
          </span>
          <span className="block text-[13px] text-texto-suave">{x.detalhe}</span>
        </span>
        <span className={cx("mt-0.5 shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold", x.selo)}>{x.rotulo}</span>
        <ChevronRight className="mt-1 size-4 shrink-0 text-texto-suave" aria-hidden />
      </Link>
    );
  });
}
