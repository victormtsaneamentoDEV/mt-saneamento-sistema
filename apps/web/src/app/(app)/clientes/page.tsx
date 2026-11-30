import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Plus, Users } from "lucide-react";
import { formatarCnpj } from "@mt-saneamento/regras";
import { Painel, Titulo } from "@/components/ui";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Clientes" };
export const dynamic = "force-dynamic";

const POR_PAGINA = 50;

function documentoFormatado(doc: string | null): string {
  if (!doc) return "";
  if (doc.length === 14) return formatarCnpj(doc);
  if (doc.length === 11) return doc.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
  return doc;
}

export default async function Clientes({ searchParams }: { searchParams: Promise<{ q?: string; p?: string }> }) {
  const s = await exigirSessaoAtiva();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const pagina = Math.max(1, Number(sp.p) || 1);
  const supabase = await clienteServidor();
  const de = (pagina - 1) * POR_PAGINA;
  const campos = "id, razao_social, fantasia, documento, cidade, uf, contato, telefone, celular, contribuinte_icms";
  const { data, count } = q
    ? await supabase.rpc("buscar_clientes", { termo: q }, { count: "exact" }).select(campos).range(de, de + POR_PAGINA - 1)
    : await supabase
        .from("clientes")
        .select(campos, { count: "exact" })
        .is("excluido_em", null)
        .order("razao_social")
        .range(de, de + POR_PAGINA - 1);
  const lista = data ?? [];
  const total = count ?? lista.length;
  const cadastra = ["admin", "gerente", "vendas"].includes(s.papel);
  const link = (p: number) => `/clientes?${new URLSearchParams({ ...(q ? { q } : {}), ...(p > 1 ? { p: String(p) } : {}) }).toString()}`;

  return (
    <>
      <Titulo
        acao={
          cadastra ? (
            <Link href="/clientes/novo" className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-marca px-3.5 text-sm font-semibold text-sobre-marca hover:bg-marca-forte">
              <Plus className="size-4" aria-hidden /> Novo cliente
            </Link>
          ) : null
        }
        subtitulo="Cadastro de clientes, CNPJ e contatos"
      >
        Clientes
      </Titulo>
      <form action="/clientes" className="mb-4 flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Buscar por nome, CNPJ ou cidade"
          aria-label="Buscar cliente"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-borda bg-superficie px-3 text-sm"
        />
        <button className="min-h-11 rounded-lg bg-marca px-4 text-sm font-semibold text-sobre-marca hover:bg-marca-forte">Buscar</button>
      </form>
      <Painel
        titulo={q ? "Resultado da busca" : "Clientes cadastrados"}
        extra={
          <>
            {total} {total === 1 ? "cliente" : "clientes"}
            {q ? ` para “${q}”` : ""}
          </>
        }
      >
        <div className="divide-y divide-borda">
        {lista.map((c) => (
          <Link key={c.id} href={`/clientes/${c.id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-superficie-2 md:px-[18px]">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{c.razao_social}</p>
              <p className="truncate text-xs text-texto-suave">
                {[documentoFormatado(c.documento) || "sem CNPJ", [c.cidade, c.uf].filter(Boolean).join("/"), c.contato, c.celular || c.telefone]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <ChevronRight className="size-4 text-texto-suave" aria-hidden />
          </Link>
        ))}
        {!lista.length ? (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-texto-suave">
            <Users className="size-8 text-marca" aria-hidden />
            {q ? "Nenhum cliente encontrado." : "Nenhum cliente cadastrado."}
            {cadastra ? (
              <Link href="/clientes/novo" className="font-medium text-marca">
                Cadastrar cliente novo
              </Link>
            ) : null}
          </div>
        ) : null}
        </div>
      </Painel>
      {total > POR_PAGINA ? (
        <nav className="mt-3 flex items-center justify-between text-sm" aria-label="Páginas">
          {pagina > 1 ? <Link href={link(pagina - 1)} className="font-medium text-marca">← Anteriores</Link> : <span />}
          <span className="text-texto-suave">
            página {pagina} de {Math.ceil(total / POR_PAGINA)}
          </span>
          {de + POR_PAGINA < total ? <Link href={link(pagina + 1)} className="font-medium text-marca">Próximos →</Link> : <span />}
        </nav>
      ) : null}
    </>
  );
}
