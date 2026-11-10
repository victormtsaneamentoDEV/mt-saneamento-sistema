"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Boxes, ClipboardList, House, Menu, Search, Truck, type LucideIcon } from "lucide-react";
import { cx } from "./ui";

interface Item {
  href: string;
  rotulo: string;
  icone: LucideIcon;
}

// Máximo de 5 itens (requisito do celular).
const ITENS: Item[] = [
  { href: "/", rotulo: "Início", icone: House },
  { href: "/estoque", rotulo: "Estoque", icone: Boxes },
  { href: "/orcamentos", rotulo: "Orçamentos", icone: ClipboardList },
  { href: "/pedidos", rotulo: "Pedidos", icone: Truck },
  { href: "/mais", rotulo: "Mais", icone: Menu },
];

export function ativo(caminho: string, href: string) {
  return href === "/" ? caminho === "/" : caminho === href || caminho.startsWith(`${href}/`);
}

/** Barra de baixo (celular) e barra lateral (computador). Orçamentos só para quem vê custo. */
export function Navegacao({ veOrcamentos = true, avisos = 0 }: { veOrcamentos?: boolean; avisos?: number }) {
  const caminho = usePathname();
  const router = useRouter();
  const itens = ITENS.filter((i) => veOrcamentos || i.href !== "/orcamentos");
  // Atalho: "/" abre a busca (fora de campos de texto).
  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      const alvo = e.target as HTMLElement;
      if (e.key !== "/" || e.ctrlKey || e.metaKey || alvo.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(alvo.tagName)) return;
      e.preventDefault();
      router.push("/busca");
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [router]);
  return (
    <>
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-borda bg-superficie/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <ul className={cx("mx-auto grid max-w-lg", itens.length === 5 ? "grid-cols-5" : "grid-cols-4")}>
          {itens.map(({ href, rotulo, icone: Icone }) => {
            const on = ativo(caminho, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={on ? "page" : undefined}
                  className={cx(
                    "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
                    on ? "text-marca" : "text-texto-suave",
                  )}
                >
                  <span className="relative">
                    <Icone className="size-5" strokeWidth={on ? 2.4 : 1.8} aria-hidden />
                    {href === "/pedidos" && avisos ? <Selo n={avisos} className="absolute -right-2.5 -top-1.5" /> : null}
                  </span>
                  {rotulo}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav aria-label="Principal" className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-borda bg-superficie p-3 md:flex">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="MT Saneamento" className="mb-6 mt-2 h-10 w-auto self-start dark:brightness-0 dark:invert" />
        <Link
          href="/busca"
          className={cx(
            "mb-3 flex min-h-11 items-center gap-3 rounded-xl border border-borda px-3 text-sm text-texto-suave hover:bg-superficie-2",
            ativo(caminho, "/busca") && "border-marca text-marca",
          )}
        >
          <Search className="size-4" aria-hidden />
          <span className="flex-1">Buscar</span>
          <kbd className="rounded border border-borda px-1.5 text-xs">/</kbd>
        </Link>
        <ul className="space-y-1">
          {itens.map(({ href, rotulo, icone: Icone }) => {
            const on = ativo(caminho, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={on ? "page" : undefined}
                  className={cx(
                    "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium",
                    on ? "bg-marca text-sobre-marca" : "text-texto hover:bg-superficie-2",
                  )}
                >
                  <Icone className="size-5" aria-hidden />
                  <span className="flex-1">{rotulo}</span>
                  {href === "/pedidos" && avisos ? <Selo n={avisos} /> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

function Selo({ n, className }: { n: number; className?: string }) {
  return (
    <span className={cx("min-w-4 rounded-full bg-perigo px-1 text-center text-[10px] font-bold leading-4 text-white", className)} aria-label={`${n} avisos novos`}>
      {n > 99 ? "99+" : n}
    </span>
  );
}
