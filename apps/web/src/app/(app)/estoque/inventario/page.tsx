import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Cartao, Titulo, cx } from "@/components/ui";
import { listarCategorias } from "@/lib/estoque";
import { dataHora } from "@/lib/formato";
import { lancaEstoque } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { FormNovoInventario } from "./novo";

export const metadata: Metadata = { title: "Inventário" };
export const dynamic = "force-dynamic";

const COR: Record<string, string> = {
  ABERTO: "bg-alerta-fundo text-alerta",
  FINALIZADO: "bg-ok-fundo text-ok",
  CANCELADO: "bg-neutro-fundo text-neutro",
};

export default async function Inventarios() {
  const s = await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  const [{ data }, categorias] = await Promise.all([
    supabase.from("inventarios").select("id, titulo, status, criado_em, categorias(nome), inventario_contagens(count)").order("id", { ascending: false }).limit(50),
    listarCategorias(),
  ]);
  const lista = data ?? [];
  return (
    <>
      <Titulo voltar="/estoque">Inventário</Titulo>
      <p className="mb-4 text-sm text-texto-suave">
        Conte o que tem na prateleira, por marca. No fim, o sistema mostra as diferenças e gera os ajustes com motivo.
      </p>
      {lancaEstoque(s.papel) ? (
        <Cartao className="mb-6 p-4">
          <h2 className="mb-3 text-[17px] font-semibold">Novo inventário</h2>
          <FormNovoInventario categorias={categorias} />
        </Cartao>
      ) : null}
      <Cartao className="divide-y divide-borda">
        {lista.length ? (
          lista.map((i) => (
            <Link key={i.id} href={`/estoque/inventario/${i.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-superficie-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  #{i.id} · {i.titulo}
                </p>
                <p className="text-xs text-texto-suave">
                  {i.categorias?.nome ?? "Avulso"} · {dataHora(i.criado_em)} · {i.inventario_contagens?.[0]?.count ?? 0} contagens
                </p>
              </div>
              <span className={cx("rounded-full px-2 py-0.5 text-xs font-semibold", COR[i.status])}>{i.status.toLowerCase()}</span>
              <ChevronRight className="size-4 text-texto-suave" aria-hidden />
            </Link>
          ))
        ) : (
          <p className="px-4 py-6 text-center text-sm text-texto-suave">Nenhum inventário ainda.</p>
        )}
      </Cartao>
    </>
  );
}
