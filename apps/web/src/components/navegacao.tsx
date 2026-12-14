"use client";

import { BotaoTema } from "@/components/botao-tema";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Boxes, Factory, ClipboardList, FileBarChart, House, Menu, Search, Truck, Users, Hammer, type LucideIcon } from "lucide-react";
import { irComMemoria } from "@/lib/memoria-navegacao";
import { cx, iniciais } from "./ui";

interface Item {
  href: string;
  rotulo: string;
  icone: LucideIcon;
  /** Só no menu lateral do computador. */
  soComputador?: boolean;
  /** Só para Fábrica, Gerente e Admin. */
  soFabrica?: boolean;
}

// Celular: máximo de 5 itens na barra de baixo.
const ITENS: Item[] = [
  { href: "/", rotulo: "Início", icone: House },
  { href: "/estoque", rotulo: "Estoque", icone: Boxes },
  { href: "/orcamentos", rotulo: "Orçamentos", icone: ClipboardList },
  // Clientes logo abaixo de Orçamentos (Victor, 19/11/2026); no celular fica em Mais (a barra de baixo tem 5 lugares).
  { href: "/clientes", rotulo: "Clientes", icone: Users, soComputador: true },
  { href: "/pedidos", rotulo: "Pedidos", icone: Truck },
  // Tela da Fábrica (Victor, 14/12/2026): Taigner marca o que fez; no celular aparece só para a Fábrica.
  { href: "/fabrica", rotulo: "Fábrica", icone: Hammer, soFabrica: true },
  // Fornecedores (Victor, 11/12/2026): contato e o que cada um trabalha; no celular fica em Mais.
  { href: "/fornecedores", rotulo: "Fornecedores", icone: Factory, soComputador: true },
  { href: "/mais/relatorios", rotulo: "Relatórios", icone: FileBarChart, soComputador: true },
  { href: "/mais", rotulo: "Mais", icone: Menu },
];

export function ativo(caminho: string, href: string) {
  if (href === "/") return caminho === "/";
  if (href === "/mais") return caminho === "/mais" || (caminho.startsWith("/mais/") && !caminho.startsWith("/mais/relatorios"));
  return caminho === href || caminho.startsWith(`${href}/`);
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
    <span className={cx("inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-epoxi", className)} aria-hidden>
      {/* Símbolo M/T da MT Saneamento (branco) no quadrado azul da marca. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marca-branca.png" alt="" width={22} height={22} className="size-[22px]" />
    </span>
  );
}

/**
 * Barra do sistema (grafite, prévia aprovada em 30/11/2026). Celular: marca, tema, busca, avisos e você.
 * Computador: marca + menu em pílulas (o ativo em pílula clara), busca, tema, avisos e você.
 */
export function BarraTopo({ nome, avisos, papel = "", veOrcamentos = true, veFabrica = false }: { nome: string; avisos: number; papel?: string; veOrcamentos?: boolean; veFabrica?: boolean }) {
  const caminho = usePathname();
  const router = useRouter();
  const ir = (destino: string) => router.push(destino, { scroll: false });
  const itens = ITENS.filter((i) => (veOrcamentos || (i.href !== "/orcamentos" && i.href !== "/clientes")) && (!i.soFabrica || veFabrica));
  return (
    <header className="barra-sistema sticky top-0 z-20 pt-[env(safe-area-inset-top)]">
      {/* Celular */}
      <div className="flex items-center gap-1 px-3 py-2 md:hidden">
        <Link href="/" className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5" aria-label="Início">
          <Marca />
          <span className="truncate whitespace-nowrap text-[15px] font-bold tracking-tight max-[359px]:hidden">MT Saneamento</span>
        </Link>
        <BotaoTema className="barra-botao" />
        <Link href="/busca" aria-label="Buscar" className="barra-botao inline-flex size-11 items-center justify-center rounded-full">
          <Search className="size-5" aria-hidden />
        </Link>
        <Link href="/pedidos/avisos" aria-label={`Avisos${avisos ? `, ${avisos} novos` : ""}`} className="barra-botao relative inline-flex size-11 items-center justify-center rounded-full">
          <Bell className="size-5" aria-hidden />
          {avisos ? <Selo n={avisos} className="absolute right-1.5 top-1.5" /> : null}
        </Link>
        <Link href="/mais" aria-label={`Sua conta: ${nome}`} className="inline-flex size-11 items-center justify-center">
          <span className="inline-flex size-9 items-center justify-center rounded-full bg-white/15 text-[13px] font-bold">{iniciais(nome)}</span>
        </Link>
      </div>

      {/* Computador */}
      <div className="mx-auto hidden max-w-6xl items-center gap-3 px-8 py-2.5 md:flex">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Início da MT Saneamento">
          <Marca className="size-8" />
        </Link>
        <nav aria-label="Principal" className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]">
          <ul className="flex gap-1">
            {itens.map(({ href, rotulo }) => {
              const on = ativo(caminho, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={(e) => irComMemoria(e, href, ir)}
                    aria-current={on ? "page" : undefined}
                    className={cx(
                      "inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm",
                      on ? "bg-white font-semibold text-grafite" : "text-grafite-suave hover:bg-white/10 hover:text-white",
                    )}
                  >
                    {rotulo}
                    {href === "/pedidos" && avisos ? <Selo n={avisos} /> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <Link
          href="/busca"
          className="flex min-h-9 shrink-0 items-center gap-2 rounded-full border border-white/15 px-3 text-sm text-grafite-suave hover:border-white/40 hover:text-white"
        >
          <Search className="size-4" aria-hidden />
          <span className="sr-only">Buscar em tudo</span>
          <kbd className="rounded border border-white/20 px-1.5 text-[11px] font-semibold">/</kbd>
        </Link>
        <BotaoTema className="barra-botao size-9 shrink-0" />
        <Link href="/mais" title={papel ? `${nome} · ${papel}` : nome} aria-label={`Sua conta: ${nome}`} className="shrink-0">
          <span className="inline-flex size-9 items-center justify-center rounded-full bg-white/15 text-[13px] font-bold">{iniciais(nome)}</span>
        </Link>
      </div>
    </header>
  );
}

/** Barra de baixo (celular). No computador o menu fica na barra do sistema (BarraTopo). Orçamentos só para quem vê custo. */
export function Navegacao({ veOrcamentos = true, avisos = 0, veFabrica = false }: { veOrcamentos?: boolean; avisos?: number; veFabrica?: boolean }) {
  const caminho = usePathname();
  const router = useRouter();
  const itens = ITENS.filter((i) => (veOrcamentos || (i.href !== "/orcamentos" && i.href !== "/clientes")) && (!i.soFabrica || veFabrica));
  // Gerente/Admin veem Fábrica só no computador (a barra do celular tem 5 lugares).
  const doCelular = itens.filter((i) => !i.soComputador && (!i.soFabrica || !veOrcamentos)).slice(0, 5);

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
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 border-t border-borda bg-superficie pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className={cx("mx-auto grid max-w-lg", doCelular.length === 5 ? "grid-cols-5" : "grid-cols-4")}>
          {doCelular.map(({ href, rotulo, icone: Icone }) => {
            const on = ativo(caminho, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={(e) => irComMemoria(e, href, (d) => router.push(d, { scroll: false }))}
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

    </>
  );
}
