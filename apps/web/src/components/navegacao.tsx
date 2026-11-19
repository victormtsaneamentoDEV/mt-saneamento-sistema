"use client";

import { BotaoTema } from "@/components/botao-tema";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Boxes, ClipboardList, FileBarChart, House, Menu, Search, Truck, Users, type LucideIcon } from "lucide-react";
import { cx } from "./ui";

interface Item {
  href: string;
  rotulo: string;
  icone: LucideIcon;
  /** Só no menu lateral do computador. */
  soComputador?: boolean;
}

// Celular: máximo de 5 itens na barra de baixo.
const ITENS: Item[] = [
  { href: "/", rotulo: "Início", icone: House },
  { href: "/estoque", rotulo: "Estoque", icone: Boxes },
  { href: "/orcamentos", rotulo: "Orçamentos", icone: ClipboardList },
  // Clientes logo abaixo de Orçamentos (Victor, 19/11/2026); no celular fica em Mais (a barra de baixo tem 5 lugares).
  { href: "/clientes", rotulo: "Clientes", icone: Users, soComputador: true },
  { href: "/pedidos", rotulo: "Pedidos", icone: Truck },
  { href: "/mais/relatorios", rotulo: "Relatórios", icone: FileBarChart, soComputador: true },
  { href: "/mais", rotulo: "Mais", icone: Menu },
];

export function ativo(caminho: string, href: string) {
  if (href === "/") return caminho === "/";
  if (href === "/mais") return caminho === "/mais" || (caminho.startsWith("/mais/") && !caminho.startsWith("/mais/relatorios"));
  return caminho === href || caminho.startsWith(`${href}/`);
}

export function iniciais(nome: string): string {
  const p = nome.trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1]![0] : (p[0]?.[1] ?? ""))).toUpperCase();
}

function Selo({ n, className }: { n: number; className?: string }) {
  return (
    <span className={cx("min-w-4 rounded-full bg-perigo px-1 text-center text-[10px] font-bold leading-4 text-white", className)} aria-label={`${n} avisos novos`}>
      {n > 99 ? "99+" : n}
    </span>
  );
}

function Marca({ className }: { className?: string }) {
  return (
    <span className={cx("inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[#13307f]", className)} aria-hidden>
      {/* Símbolo M/T da MT Saneamento (branco) no quadrado azul da marca. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marca-branca.png" alt="" width={22} height={22} className="size-[22px]" />
    </span>
  );
}

/** Barra de topo (celular): marca, busca, avisos e você. */
export function BarraTopo({ nome, avisos }: { nome: string; avisos: number }) {
  return (
    <header className="sticky top-0 z-20 flex items-center gap-1 border-b border-borda bg-superficie/95 px-3 py-2 backdrop-blur md:hidden">
      <Link href="/" className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5" aria-label="Início">
        <Marca />
        <span className="truncate whitespace-nowrap text-[15px] font-bold tracking-tight max-[359px]:hidden">MT Saneamento</span>
      </Link>
      <BotaoTema />
      <Link href="/busca" aria-label="Buscar" className="inline-flex size-11 items-center justify-center rounded-full hover:bg-superficie-2">
        <Search className="size-5" aria-hidden />
      </Link>
      <Link href="/pedidos/avisos" aria-label={`Avisos${avisos ? `, ${avisos} novos` : ""}`} className="relative inline-flex size-11 items-center justify-center rounded-full hover:bg-superficie-2">
        <Bell className="size-5" aria-hidden />
        {avisos ? <Selo n={avisos} className="absolute right-1.5 top-1.5" /> : null}
      </Link>
      <Link href="/mais" aria-label={`Sua conta: ${nome}`} className="inline-flex size-11 items-center justify-center">
        <span className="inline-flex size-9 items-center justify-center rounded-full bg-marca-suave text-[13px] font-bold text-marca">{iniciais(nome)}</span>
      </Link>
    </header>
  );
}

/** Barra de baixo (celular) e menu lateral (computador). Orçamentos só para quem vê custo. */
export function Navegacao({ veOrcamentos = true, avisos = 0, nome = "", papel = "" }: { veOrcamentos?: boolean; avisos?: number; nome?: string; papel?: string }) {
  const caminho = usePathname();
  const router = useRouter();
  const itens = ITENS.filter((i) => veOrcamentos || (i.href !== "/orcamentos" && i.href !== "/clientes"));
  const doCelular = itens.filter((i) => !i.soComputador);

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
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 border-t border-borda bg-superficie/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <ul className={cx("mx-auto grid max-w-lg", doCelular.length === 5 ? "grid-cols-5" : "grid-cols-4")}>
          {doCelular.map(({ href, rotulo, icone: Icone }) => {
            const on = ativo(caminho, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={on ? "page" : undefined}
                  className={cx("flex min-h-[3.75rem] flex-col items-center justify-center gap-0.5 text-[11px]", on ? "font-semibold text-marca" : "font-medium text-texto-suave")}
                >
                  <span className={cx("relative flex h-7 w-12 items-center justify-center rounded-full transition-colors", on && "bg-marca-suave")}>
                    <Icone className="size-5" strokeWidth={on ? 2.3 : 1.8} aria-hidden />
                    {href === "/pedidos" && avisos ? <Selo n={avisos} className="absolute -top-1 right-0.5" /> : null}
                  </span>
                  {rotulo}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav aria-label="Principal" className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-borda bg-superficie px-3 py-5 md:flex">
        <div className="mb-5 flex items-center justify-between gap-2 pl-2">
          <Link href="/" className="flex items-center" aria-label="Início da MT Saneamento">
            {/* Logo completa da MT (no tema escuro fica clara). */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="MT Saneamento" className="logo-tema h-9 w-auto" />
          </Link>
          <BotaoTema className="size-9" />
        </div>
        <Link
          href="/busca"
          className={cx(
            "mb-4 flex min-h-10 items-center gap-2.5 rounded-xl border bg-fundo px-3 text-sm text-texto-suave hover:border-borda-forte",
            ativo(caminho, "/busca") ? "border-marca text-marca" : "border-borda",
          )}
        >
          <Search className="size-4" aria-hidden />
          <span className="flex-1">Buscar em tudo</span>
          <kbd className="rounded-md border border-borda-forte bg-superficie px-1.5 text-[11px] font-semibold">/</kbd>
        </Link>
        <ul className="space-y-0.5">
          {itens.map(({ href, rotulo, icone: Icone }) => {
            const on = ativo(caminho, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={on ? "page" : undefined}
                  className={cx("flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm", on ? "bg-marca-suave font-semibold text-marca" : "font-medium text-texto-suave hover:bg-superficie-2 hover:text-texto")}
                >
                  <Icone className="size-[18px]" strokeWidth={on ? 2.2 : 1.8} aria-hidden />
                  <span className="flex-1">{rotulo}</span>
                  {href === "/pedidos" && avisos ? <Selo n={avisos} /> : null}
                </Link>
              </li>
            );
          })}
        </ul>
        <Link href="/mais" className="mt-auto flex items-center gap-2.5 rounded-xl px-2 py-2 hover:bg-superficie-2">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-marca-suave text-[13px] font-bold text-marca">{iniciais(nome)}</span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{nome}</span>
            <span className="block truncate text-xs text-texto-suave">{papel}</span>
          </span>
        </Link>
      </nav>
    </>
  );
}
