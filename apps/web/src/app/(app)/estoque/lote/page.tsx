import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Titulo } from "@/components/ui";
import { lancaEstoque } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { FormLote } from "./form";

export const metadata: Metadata = { title: "Lançar em lote" };

export default async function Lote() {
  const s = await exigirSessaoAtiva();
  if (!lancaEstoque(s.papel)) redirect("/estoque");
  const supabase = await clienteServidor();
  const { data: marcas } = await supabase.from("marcas").select("id, nome").eq("ativa", true).order("prioridade");
  return (
    <>
      <Titulo voltar="/estoque">Lançar em lote</Titulo>
      <p className="mb-4 text-sm text-texto-suave">Para dar baixa de uma nota faturada inteira (ou entrada de uma compra) de uma vez.</p>
      <FormLote marcas={marcas ?? []} />
    </>
  );
}
