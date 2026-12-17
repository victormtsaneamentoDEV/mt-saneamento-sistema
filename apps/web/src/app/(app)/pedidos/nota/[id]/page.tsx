import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Titulo } from "@/components/ui";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { EditorNota } from "./editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Nota fiscal (teste)" };

const MEXE_NOTA = ["admin", "gerente", "vendas", "estoque", "logistica"];

export default async function NotaFiscal({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const s = await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  const { data: n } = await supabase.from("notas_fiscais").select("*").eq("id", id).maybeSingle();
  if (!n) notFound();
  const [{ data: itens }, { data: p }] = await Promise.all([
    supabase.from("notas_fiscais_itens").select("*").eq("nota_id", id).order("ordem"),
    supabase.from("pedidos").select("id, numero").eq("id", n.pedido_id).maybeSingle(),
  ]);
  return (
    <div className="mx-auto max-w-5xl">
      <Titulo voltar={`/pedidos/${n.pedido_id}?aba=entrega`}>
        {n.numero ? `NF ${n.numero}-${n.serie}` : "Nota fiscal (rascunho)"} · Pedido nº {p?.numero ?? "?"}
      </Titulo>
      <EditorNota nota={n} itens={itens ?? []} podeMexer={MEXE_NOTA.includes(s.papel)} />
    </div>
  );
}
