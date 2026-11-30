"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cx } from "@/components/ui";
import type { PendenciaInicio, Tom } from "@/lib/inicio";

const CHAVE = "sua-vez-vistos";
/** Com o Início aberto, procura pendências novas a cada minuto (só com a aba visível). */
const INTERVALO_MS = 60_000;

/** Faixa de severidade: perigo = vermelho, alerta = amarelo obra, marca = azul epóxi, ok = verde. */
const FAIXA: Record<Tom, string> = {
  perigo: "bg-perigo",
  alerta: "bg-obra",
  marca: "bg-epoxi",
  ok: "bg-ok",
};

const id = (p: PendenciaInicio) => `${p.href}|${p.titulo}|${p.rotulo}`;

function lerVistos(): Set<string> | null {
  try {
    const v = localStorage.getItem(CHAVE);
    return v ? new Set(JSON.parse(v) as string[]) : null;
  } catch {
    return null;
  }
}

/**
 * "O que precisa de você hoje": faixa colorida, título, subtítulo e botão de ação.
 * Os itens entram em sequência; o que apareceu desde a última visita desliza de cima e ganha o selo "novo".
 */
export function SuaVezLista({ itens }: { itens: PendenciaInicio[] }) {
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

  if (!itens.length)
    return <p className="px-5 py-8 text-center text-sm text-texto-suave">Nada pendente com você agora.</p>;

  return (
    <ul className="divide-y divide-borda">
      {itens.map((x, i) => {
        const k = id(x);
        const novo = novos.has(k);
        return (
          <li key={k}>
            <Link
              href={x.href}
              className={cx(
                "group grid grid-cols-[4px_minmax(0,1fr)] items-center gap-x-3.5 gap-y-2 py-3.5 pr-4 hover:bg-superficie-2 min-[421px]:grid-cols-[4px_minmax(0,1fr)_auto] md:pr-5",
                novo ? "item-novo" : "item-entra",
              )}
              style={novo ? undefined : { animationDelay: `${Math.min(i, 8) * 55}ms` }}
            >
              <span className={cx("row-span-2 self-stretch rounded-r-[3px] min-[421px]:row-span-1", FAIXA[x.tom])} aria-hidden />
              <span className="min-w-0">
                <span className="flex items-center gap-2">
                  <span className="truncate font-semibold">{x.titulo}</span>
                  {novo ? (
                    <span className="shrink-0 rounded-full bg-epoxi px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide text-white">
                      novo
                    </span>
                  ) : null}
                </span>
                <span className="mt-0.5 block text-[13px] text-texto-suave">{x.detalhe}</span>
              </span>
              <span className="justify-self-start whitespace-nowrap rounded-md border border-borda bg-fundo px-3 py-1.5 text-[13px] font-semibold group-hover:border-epoxi group-hover:text-epoxi min-[421px]:justify-self-end">
                {x.rotulo}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
