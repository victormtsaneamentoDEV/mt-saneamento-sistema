"use client";

import { useMemo, useState, useTransition } from "react";
import { Botao } from "@/components/ui";
import { acaoFabrica } from "./acoes";

export interface Tubo {
  id: string;
  descricao: string;
  dn: number | null;
  marcas: { id: number; nome: string; saldo: number }[];
}

interface Item {
  id: number;
  ordem: number;
  descricao: string;
  unidade: string;
  quantidade: number;
  fab_status: string | null;
}

/** DN do item: "DN 500" ou o número depois do código (TFL.10 200 …). */
function dnDoItem(d: string): number | null {
  const m = d.match(/DN\s*(\d{2,4})/i) ?? d.match(/\s(\d{2,4})(?:\s|$)/);
  return m ? Number(m[1]) : null;
}

/** Comprimento em metros: "L=3,00" (m), "L=700"/"L700" (mm) ou o número de 4 dígitos do nome PAM (mm). */
export function comprimentoM(d: string): number | null {
  const l = d.match(/L\s*=?\s*(\d+(?:[.,]\d+)?)/i);
  if (l) {
    const v = Number(l[1].replace(",", "."));
    return v > 20 ? v / 1000 : v;
  }
  const mm = d.match(/\s(\d{4})(?:\s|$)/);
  return mm ? Number(mm[1]) / 1000 : null;
}

export function ItemFabrica({ item, tubos, pode }: { item: Item; tubos: Tubo[]; pode: boolean }) {
  const [abrir, setAbrir] = useState(false);
  const [erro, setErro] = useState("");
  const [pend, start] = useTransition();
  const dn = dnDoItem(item.descricao);
  const esgoto = /ESG|TUBINT/i.test(item.descricao);
  const sugestao = useMemo(
    () => tubos.find((t) => t.dn === dn && /ESGOTO/i.test(t.descricao) === esgoto) ?? tubos.find((t) => t.dn === dn),
    [tubos, dn, esgoto],
  );
  const [tubo, setTubo] = useState(sugestao?.id ?? "");
  const t = tubos.find((x) => x.id === tubo);
  const [marca, setMarca] = useState<number | "">(sugestao?.marcas.sort((a, b) => b.saldo - a.saldo)[0]?.id ?? "");
  const comp = comprimentoM(item.descricao);
  const [metros, setMetros] = useState(comp && item.unidade === "UN" ? String(+(comp * item.quantidade).toFixed(3)) : item.unidade === "M" ? String(item.quantidade) : "");

  function rodar(acao: "COMECAR" | "PRONTO" | "DESFAZER", extra: { tubo?: string; marca?: number; metros?: number } = {}) {
    setErro("");
    start(async () => {
      const r = await acaoFabrica({ item: item.id, acao, ...extra });
      if (r.erro) setErro(r.erro);
      else setAbrir(false);
    });
  }

  return (
    <li className="px-4 py-3 md:px-[18px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-medium">{item.descricao}</div>
          <div className="num text-sm text-texto-suave">
            {item.quantidade} {item.unidade}
            {item.fab_status === "FAZENDO" ? " · fazendo" : item.fab_status === "PRONTO" ? " · pronto" : ""}
          </div>
        </div>
        {pode ? (
          <div className="flex gap-2">
            {!item.fab_status ? <Botao disabled={pend} onClick={() => rodar("COMECAR")}>Comecei</Botao> : null}
            {item.fab_status !== "PRONTO" ? <Botao disabled={pend} variante="secundario" onClick={() => setAbrir(!abrir)}>Pronto</Botao> : null}
            {item.fab_status ? <Botao disabled={pend} variante="secundario" onClick={() => rodar("DESFAZER")}>Desfazer</Botao> : null}
          </div>
        ) : null}
      </div>
      {abrir ? (
        <div className="mt-3 grid gap-2 rounded-lg border border-borda bg-superficie-2 p-3 text-sm md:grid-cols-[2fr_1fr_1fr_auto] md:items-end">
          <label className="grid gap-1">
            Tubo usado (baixa do estoque)
            <select className="min-h-11 rounded-xl border border-borda bg-superficie px-2 text-sm" value={tubo} onChange={(e) => { setTubo(e.target.value); setMarca(""); }}>
              <option value="">Sem baixa de tubo</option>
              {tubos.map((x) => (
                <option key={x.id} value={x.id}>{x.descricao}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1">
            Marca
            <select className="min-h-11 rounded-xl border border-borda bg-superficie px-2 text-sm" value={marca} disabled={!t} onChange={(e) => setMarca(e.target.value ? Number(e.target.value) : "")}>
              <option value="">—</option>
              {t?.marcas.map((m) => (
                <option key={m.id} value={m.id}>{m.nome} ({m.saldo} m)</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1">
            Metros
            <input className="min-h-11 rounded-xl border border-borda bg-superficie px-2 text-sm num" inputMode="decimal" value={metros} disabled={!t} onChange={(e) => setMetros(e.target.value)} />
          </label>
          <Botao
            disabled={pend}
            onClick={() =>
              rodar("PRONTO", t ? { tubo, marca: marca === "" ? undefined : marca, metros: Number(metros.replace(",", ".")) || undefined } : {})
            }
          >
            Confirmar
          </Botao>
        </div>
      ) : null}
      {erro ? <p className="mt-2 text-sm text-perigo">{erro}</p> : null}
    </li>
  );
}
