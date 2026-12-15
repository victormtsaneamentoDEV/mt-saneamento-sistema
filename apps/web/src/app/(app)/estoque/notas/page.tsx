import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Painel, Pilula, Titulo } from "@/components/ui";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { moeda } from "@/lib/formato";
import { definirNcm, definirNcmEntrada, ligarItem } from "./acoes";
import { ImportarNotas } from "./form";

export const metadata: Metadata = { title: "Notas de compra" };

const ncmFmt = (n: string | null) => (n ? `${n.slice(0, 4)}.${n.slice(4, 6)}.${n.slice(6)}` : "—");
const data = (d: string | null) => (d ? new Date(d).toLocaleDateString("pt-BR") : "");

export default async function NotasCompra({ searchParams }: { searchParams: Promise<{ aba?: string; q?: string; so?: string }> }) {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "estoque"].includes(s.papel)) redirect("/estoque");
  const { aba = "notas", q = "", so = "" } = await searchParams;
  const supabase = await clienteServidor();

  const [{ count: semNcm }, { count: total }, { count: soltos }] = await Promise.all([
    supabase.from("produtos").select("id", { count: "exact", head: true }).eq("ativo", true).is("excluido_em", null).is("ncm", null),
    supabase.from("produtos").select("id", { count: "exact", head: true }).eq("ativo", true).is("excluido_em", null),
    supabase.from("notas_compra_itens").select("id", { count: "exact", head: true }).is("produto_id", null),
  ]);

  return (
    <>
      <Titulo voltar="/estoque">Notas de compra (NCM)</Titulo>
      <p className="mb-4 text-sm text-texto-suave">
        Produtos com NCM: <b>{(total ?? 0) - (semNcm ?? 0)}</b> de {total ?? 0} · itens de nota sem produto: <b>{soltos ?? 0}</b>
      </p>
      <div className="mb-4 flex flex-wrap gap-2">
        <Pilula href="?aba=notas" ativa={aba === "notas"}>Importar e notas</Pilula>
        <Pilula href="?aba=ligar" ativa={aba === "ligar"}>Itens sem produto ({soltos ?? 0})</Pilula>
        <Pilula href="?aba=entrada" ativa={aba === "entrada"}>NCM de entrada</Pilula>
        <Pilula href="?aba=porncm" ativa={aba === "porncm"}>Por NCM</Pilula>
        <Pilula href="?aba=semncm" ativa={aba === "semncm"}>Produtos sem NCM ({semNcm ?? 0})</Pilula>
      </div>
      {aba === "ligar" ? <Ligar /> : aba === "semncm" ? <SemNcm q={q} /> : aba === "porncm" ? <PorNcm q={q} /> : aba === "entrada" ? <NcmEntrada q={q} so={so} /> : <Notas />}
    </>
  );

  async function Notas() {
    const { data: notas } = await supabase
      .from("notas_compra")
      .select("id, numero, emitida_em, fornecedor_nome, valor, notas_compra_itens(produto_id)")
      .order("emitida_em", { ascending: false })
      .limit(100);
    return (
      <div className="space-y-4">
        <ImportarNotas />
        <Painel titulo="Notas importadas" extra={`${notas?.length ?? 0}`}>
          <ul className="divide-y divide-borda text-sm">
            {(notas ?? []).map((n) => {
              const it = n.notas_compra_itens as unknown as { produto_id: string | null }[];
              const lig = it.filter((i) => i.produto_id).length;
              return (
                <li key={n.id} className="flex flex-wrap justify-between gap-2 px-4 py-2.5">
                  <span>
                    <b>NF {n.numero}</b> · {n.fornecedor_nome} · {data(n.emitida_em)}
                  </span>
                  <span className="text-texto-suave">
                    {lig}/{it.length} ligados · {n.valor != null ? moeda(Number(n.valor)) : ""}
                  </span>
                </li>
              );
            })}
            {!notas?.length ? <li className="px-4 py-3 text-texto-suave">Nenhuma nota ainda.</li> : null}
          </ul>
        </Painel>
      </div>
    );
  }

  async function Ligar() {
    const { data: itens } = await supabase
      .from("notas_compra_itens")
      .select("id, codigo, descricao, ncm, unidade, quantidade, notas_compra(numero, fornecedor_nome)")
      .is("produto_id", null)
      .order("id", { ascending: false })
      .limit(200);
    return (
      <Painel titulo="Ligar ao produto" extra="digite o código do produto no sistema">
        <ul className="divide-y divide-borda text-sm">
          {(itens ?? []).map((i) => {
            const n = i.notas_compra as unknown as { numero: string; fornecedor_nome: string | null } | null;
            return (
              <li key={i.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5">
                <span className="min-w-0 flex-1">
                  <b>{i.descricao}</b>
                  <span className="block text-xs text-texto-suave">
                    {i.codigo ?? "sem código"} · NCM {ncmFmt(i.ncm)} · NF {n?.numero} {n?.fornecedor_nome ?? ""}
                  </span>
                </span>
                <form action={ligarItem} className="flex gap-1">
                  <input type="hidden" name="item" value={i.id} />
                  <input name="codigo" placeholder="Código" className="h-9 w-32 rounded-lg border border-borda bg-fundo px-2" />
                  <button className="h-9 rounded-lg bg-marca px-3 text-sm font-semibold text-sobre-marca">Ligar</button>
                </form>
              </li>
            );
          })}
          {!itens?.length ? <li className="px-4 py-3 text-texto-suave">Tudo ligado.</li> : null}
        </ul>
      </Painel>
    );
  }

  async function SemNcm({ q }: { q: string }) {
    let consulta = supabase
      .from("produtos")
      .select("id, codigo, descricao, categorias(nome)")
      .eq("ativo", true)
      .is("excluido_em", null)
      .is("ncm", null)
      .order("descricao")
      .limit(200);
    if (q) consulta = consulta.ilike("descricao", `%${q.replace(/[%_]/g, "")}%`);
    const { data: prods } = await consulta;
    return (
      <Painel titulo="Produtos sem NCM" extra="200 por vez">
        <form className="border-b border-borda px-4 py-2.5">
          <input type="hidden" name="aba" value="semncm" />
          <input name="q" defaultValue={q} placeholder="Procurar" className="h-9 w-full rounded-lg border border-borda bg-fundo px-2 text-sm" />
        </form>
        <ul className="divide-y divide-borda text-sm">
          {(prods ?? []).map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5">
              <span className="min-w-0 flex-1">
                <b>{p.descricao}</b>
                <span className="block text-xs text-texto-suave">
                  {p.codigo} · {(p.categorias as unknown as { nome: string } | null)?.nome ?? ""}
                </span>
              </span>
              <form action={definirNcm} className="flex gap-1">
                <input type="hidden" name="produto" value={p.id} />
                <input name="ncm" placeholder="NCM (8 dígitos)" inputMode="numeric" className="h-9 w-36 rounded-lg border border-borda bg-fundo px-2" />
                <button className="h-9 rounded-lg border border-borda px-3 text-sm font-semibold">Salvar</button>
              </form>
            </li>
          ))}
        </ul>
      </Painel>
    );
  }

  async function PorNcm({ q }: { q: string }) {
    const { data: prods } = await supabase
      .from("produtos")
      .select("id, codigo, descricao, ncm, categorias(nome)")
      .eq("ativo", true)
      .is("excluido_em", null)
      .not("ncm", "is", null)
      .order("descricao")
      .limit(2000);
    const filtro = q.replace(/\D/g, "");
    const grupos = new Map<string, { cats: Map<string, number>; itens: { codigo: string; descricao: string }[] }>();
    for (const p of prods ?? []) {
      const ncm = p.ncm as string;
      if (filtro && !ncm.startsWith(filtro)) continue;
      const g = grupos.get(ncm) ?? { cats: new Map<string, number>(), itens: [] as { codigo: string; descricao: string }[] };
      const cat = (p.categorias as unknown as { nome: string } | null)?.nome ?? "Sem categoria";
      g.cats.set(cat, (g.cats.get(cat) ?? 0) + 1);
      g.itens.push({ codigo: p.codigo, descricao: p.descricao });
      grupos.set(ncm, g);
    }
    const fmt = (n: string) => `${n.slice(0, 4)}.${n.slice(4, 6)}.${n.slice(6)}`;
    return (
      <Painel titulo="Produtos por NCM" extra={`${grupos.size} NCM`}>
        <form className="border-b border-borda px-4 py-2.5">
          <input type="hidden" name="aba" value="porncm" />
          <input name="q" defaultValue={q} placeholder="Procurar NCM" inputMode="numeric" className="h-9 w-full rounded-lg border border-borda bg-fundo px-2 text-sm" />
        </form>
        <ul className="divide-y divide-borda text-sm">
          {[...grupos.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([ncm, g]) => (
            <li key={ncm}>
              <details>
                <summary className="flex cursor-pointer flex-wrap items-center gap-2 px-4 py-2.5">
                  <b className="tabular-nums">{fmt(ncm)}</b>
                  <span className="text-texto-suave">{g.itens.length} produtos</span>
                  <span className="w-full text-xs text-texto-suave">{[...g.cats.keys()].join(" · ")}</span>
                </summary>
                <ul className="bg-superficie-2 px-4 py-2 text-xs">
                  {g.itens.map((i) => (
                    <li key={i.codigo} className="py-0.5">{i.codigo} — {i.descricao}</li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      </Painel>
    );
  }

  async function NcmEntrada({ q, so }: { q: string; so: string }) {
    let consulta = supabase
      .from("produtos")
      .select("id, codigo, descricao, ncm, ncm_entrada, categorias(nome)")
      .eq("ativo", true)
      .is("excluido_em", null)
      .order("descricao")
      .limit(300);
    if (so === "sem") consulta = consulta.is("ncm_entrada", null);
    if (q) consulta = consulta.or(`descricao.ilike.%${q.replace(/[%_,()]/g, "")}%,codigo.ilike.%${q.replace(/[%_,()]/g, "")}%`);
    const { data: prods } = await consulta;
    return (
      <Painel titulo="NCM de entrada" extra="separado do NCM atual">
        <form className="flex flex-wrap gap-2 border-b border-borda px-4 py-2.5">
          <input type="hidden" name="aba" value="entrada" />
          <input name="q" defaultValue={q} placeholder="Procurar produto ou código" className="h-9 min-w-0 flex-1 rounded-lg border border-borda bg-fundo px-2 text-sm" />
          <label className="flex items-center gap-1 text-sm">
            <input type="checkbox" name="so" value="sem" defaultChecked={so === "sem"} /> Só sem NCM de entrada
          </label>
          <button className="h-9 rounded-lg border border-borda px-3 text-sm font-semibold">Filtrar</button>
        </form>
        <ul className="divide-y divide-borda text-sm">
          {(prods ?? []).map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5">
              <span className="min-w-0 flex-1">
                <b>{p.descricao}</b>
                <span className="block text-xs text-texto-suave">
                  {p.codigo} · {(p.categorias as unknown as { nome: string } | null)?.nome ?? ""} · NCM atual {p.ncm ?? "—"}
                </span>
              </span>
              <form action={definirNcmEntrada} className="flex gap-1">
                <input type="hidden" name="produto" value={p.id} />
                <input name="ncm" defaultValue={p.ncm_entrada ?? ""} placeholder="NCM entrada" inputMode="numeric" className="h-9 w-32 rounded-lg border border-borda bg-fundo px-2" />
                <button className="h-9 rounded-lg border border-borda px-3 text-sm font-semibold">Salvar</button>
              </form>
            </li>
          ))}
        </ul>
      </Painel>
    );
  }
}
