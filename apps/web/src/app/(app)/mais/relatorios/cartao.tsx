"use client";

import { useState } from "react";
import { FileDown, FileSpreadsheet } from "lucide-react";
import { Cartao } from "@/components/ui";
import type { TipoRelatorio } from "@/lib/relatorios/dados";

const COM_CATEGORIA: TipoRelatorio[] = ["estoque", "estoque_dn", "compra", "movimentacoes"];
const COM_PERIODO: TipoRelatorio[] = ["movimentacoes", "vendas"];

function hoje() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cuiaba" }).format(new Date());
}

const campo = "min-h-11 w-full rounded-xl border border-borda bg-superficie px-3 text-base";

export function CartaoRelatorio(p: {
  tipo: TipoRelatorio;
  titulo: string;
  descricao: string;
  categorias: Array<{ id: number; nome: string }>;
  inventarios: Array<{ id: number; titulo: string }>;
}) {
  const [categoria, setCategoria] = useState("");
  const [comSaldo, setComSaldo] = useState(true);
  const [de, setDe] = useState(() => `${hoje().slice(0, 8)}01`);
  const [ate, setAte] = useState(hoje);
  const [tipoMov, setTipoMov] = useState("");
  const [inventario, setInventario] = useState(p.inventarios[0]?.id ? String(p.inventarios[0].id) : "");

  function url(formato: "pdf" | "xlsx") {
    const q = new URLSearchParams({ formato });
    if (COM_CATEGORIA.includes(p.tipo) && categoria) q.set("categoria", categoria);
    if ((p.tipo === "estoque" || p.tipo === "estoque_dn") && comSaldo) q.set("comSaldo", "1");
    if (COM_PERIODO.includes(p.tipo)) {
      q.set("de", de);
      q.set("ate", ate);
    }
    if (p.tipo === "movimentacoes" && tipoMov) q.set("tipoMov", tipoMov);
    if (p.tipo === "inventario") q.set("inventario", inventario);
    return `/mais/relatorios/${p.tipo}?${q}`;
  }

  const semInventario = p.tipo === "inventario" && !inventario;
  const id = (s: string) => `${p.tipo}-${s}`;

  return (
    <Cartao className="p-4" aria-labelledby={id("titulo")}>
      <h2 id={id("titulo")} className="font-semibold">
        {p.titulo}
      </h2>
      <p className="mt-0.5 text-sm text-texto-suave">{p.descricao}</p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {COM_CATEGORIA.includes(p.tipo) ? (
          <label className="block" htmlFor={id("categoria")}>
            <span className="mb-1 block text-sm font-medium">Categoria</span>
            <select id={id("categoria")} value={categoria} onChange={(e) => setCategoria(e.target.value)} className={campo}>
              <option value="">Todas</option>
              {p.categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {p.tipo === "estoque" || p.tipo === "estoque_dn" ? (
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <input type="checkbox" className="size-5" checked={comSaldo} onChange={(e) => setComSaldo(e.target.checked)} />
            Só produtos com saldo
          </label>
        ) : null}
        {COM_PERIODO.includes(p.tipo) ? (
          <>
            <label className="block" htmlFor={id("de")}>
              <span className="mb-1 block text-sm font-medium">De</span>
              <input id={id("de")} type="date" value={de} onChange={(e) => setDe(e.target.value)} className={campo} />
            </label>
            <label className="block" htmlFor={id("ate")}>
              <span className="mb-1 block text-sm font-medium">Até</span>
              <input id={id("ate")} type="date" value={ate} onChange={(e) => setAte(e.target.value)} className={campo} />
            </label>
          </>
        ) : null}
        {p.tipo === "movimentacoes" ? (
          <label className="block" htmlFor={id("tipo")}>
            <span className="mb-1 block text-sm font-medium">Tipo</span>
            <select id={id("tipo")} value={tipoMov} onChange={(e) => setTipoMov(e.target.value)} className={campo}>
              <option value="">Entradas e saídas</option>
              <option value="ENTRADAS">Só entradas</option>
              <option value="SAIDAS">Só saídas</option>
            </select>
          </label>
        ) : null}
        {p.tipo === "inventario" ? (
          p.inventarios.length ? (
            <label className="block" htmlFor={id("inventario")}>
              <span className="mb-1 block text-sm font-medium">Inventário</span>
              <select id={id("inventario")} value={inventario} onChange={(e) => setInventario(e.target.value)} className={campo}>
                {p.inventarios.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.titulo}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="text-sm text-texto-suave">Nenhum inventário feito ainda.</p>
          )
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <a
          href={semInventario ? undefined : url("pdf")}
          target="_blank"
          rel="noopener"
          aria-disabled={semInventario}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-marca text-sm font-semibold text-sobre-marca aria-disabled:pointer-events-none aria-disabled:opacity-50"
        >
          <FileDown className="size-4" aria-hidden /> PDF
        </a>
        <a
          href={semInventario ? undefined : url("xlsx")}
          aria-disabled={semInventario}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-borda bg-superficie text-sm font-semibold aria-disabled:pointer-events-none aria-disabled:opacity-50"
        >
          <FileSpreadsheet className="size-4" aria-hidden /> Excel
        </a>
      </div>
    </Cartao>
  );
}
