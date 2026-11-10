"use client";

import { useState } from "react";
import { FileDown, X } from "lucide-react";
import { SeletorProduto } from "@/components/seletor-produto";
import { Cartao, cx } from "@/components/ui";

const campo = "min-h-11 w-full rounded-xl border border-borda bg-superficie px-3 text-base";

export function FormEtiquetas({ categorias, codigosIniciais }: { categorias: Array<{ id: number; nome: string }>; codigosIniciais: string }) {
  const [modo, setModo] = useState<"categoria" | "produtos">(codigosIniciais ? "produtos" : "categoria");
  const [categoria, setCategoria] = useState(categorias[0]?.id ? String(categorias[0].id) : "");
  const [comSaldo, setComSaldo] = useState(true);
  const [produtos, setProdutos] = useState<Array<{ codigo: string; descricao: string }>>(() =>
    codigosIniciais ? codigosIniciais.split(",").filter(Boolean).map((c) => ({ codigo: c, descricao: c })) : [],
  );
  const [copias, setCopias] = useState("1");
  const [pular, setPular] = useState("0");
  const [marca, setMarca] = useState(false);

  const q = new URLSearchParams({ copias, pular });
  if (marca) q.set("marca", "1");
  if (modo === "categoria") {
    q.set("categoria", categoria);
    if (comSaldo) q.set("comSaldo", "1");
  } else q.set("codigos", produtos.map((p) => p.codigo).join(","));
  const pronto = modo === "categoria" ? Boolean(categoria) : produtos.length > 0;

  return (
    <Cartao className="space-y-4 p-4">
      <div role="radiogroup" aria-label="Quais produtos" className="grid grid-cols-2 gap-2">
        {(
          [
            ["categoria", "Por categoria"],
            ["produtos", "Escolher produtos"],
          ] as const
        ).map(([v, r]) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={modo === v}
            onClick={() => setModo(v)}
            className={cx("min-h-11 rounded-xl border text-sm font-semibold", modo === v ? "border-marca bg-marca text-sobre-marca" : "border-borda bg-superficie")}
          >
            {r}
          </button>
        ))}
      </div>

      {modo === "categoria" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block" htmlFor="etq-cat">
            <span className="mb-1 block text-sm font-medium">Categoria</span>
            <select id="etq-cat" value={categoria} onChange={(e) => setCategoria(e.target.value)} className={campo}>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <input type="checkbox" className="size-5" checked={comSaldo} onChange={(e) => setComSaldo(e.target.checked)} /> Só produtos com saldo
          </label>
        </div>
      ) : (
        <div>
          <SeletorProduto
            placeholder="Adicionar produto às etiquetas"
            aoEscolher={(p) => setProdutos((l) => (l.some((x) => x.codigo === p.codigo) ? l : [...l, { codigo: p.codigo, descricao: p.descricao }]))}
          />
          {produtos.length ? (
            <ul className="mt-2 divide-y divide-borda rounded-xl border border-borda">
              {produtos.map((p) => (
                <li key={p.codigo} className="flex items-center gap-2 px-3 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">
                    {p.descricao} <span className="text-texto-suave">· {p.codigo}</span>
                  </span>
                  <button type="button" aria-label={`Tirar ${p.codigo}`} onClick={() => setProdutos((l) => l.filter((x) => x.codigo !== p.codigo))}>
                    <X className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <label className="block" htmlFor="etq-copias">
          <span className="mb-1 block text-sm font-medium">Cópias de cada</span>
          <select id="etq-copias" value={copias} onChange={(e) => setCopias(e.target.value)} className={campo}>
            {[1, 2, 3, 4, 5, 10].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label className="block" htmlFor="etq-pular">
          <span className="mb-1 block text-sm font-medium">Já usadas na folha</span>
          <select id="etq-pular" value={pular} onChange={(e) => setPular(e.target.value)} className={campo}>
            {Array.from({ length: 24 }, (_, i) => (
              <option key={i} value={i}>
                {i === 0 ? "Folha nova" : `${i} (começa na ${i + 1}ª)`}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-5" checked={marca} onChange={(e) => setMarca(e.target.checked)} /> Mostrar a marca com mais saldo
      </label>

      <a
        href={pronto ? `/estoque/etiquetas/pdf?${q}` : undefined}
        target="_blank"
        rel="noopener"
        aria-disabled={!pronto}
        className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-marca text-sm font-semibold text-sobre-marca aria-disabled:pointer-events-none aria-disabled:opacity-50"
      >
        <FileDown className="size-4" aria-hidden /> Gerar etiquetas (PDF)
      </a>
    </Cartao>
  );
}
