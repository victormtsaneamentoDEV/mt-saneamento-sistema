import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Titulo } from "@/components/ui";
import { registraCompra, veCusto } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { FormCompra } from "./form";

export const metadata: Metadata = { title: "Nova compra" };

export default async function NovaCompra() {
  const s = await exigirSessaoAtiva();
  if (!registraCompra(s.papel)) redirect("/estoque/compras");
  const supabase = await clienteServidor();
  const [{ data: marcas }, { data: anteriores }] = await Promise.all([
    supabase.from("marcas").select("id, nome").eq("ativa", true).order("prioridade"),
    supabase.from("compras").select("fornecedor").order("id", { ascending: false }).limit(200),
  ]);
  const fornecedores = [...new Set([...(marcas ?? []).filter((m) => m.nome !== "SEM MARCA").map((m) => m.nome), ...(anteriores ?? []).map((c) => c.fornecedor)])];
  return (
    <>
      <Titulo voltar="/estoque/compras">Nova compra</Titulo>
      <p className="mb-4 text-sm text-texto-suave">
        Registre o que foi pedido ao fornecedor. Nada entra no estoque agora: os itens ficam &quot;a caminho&quot; e a entrada é lançada quando chegarem.
      </p>
      <FormCompra marcas={marcas ?? []} fornecedores={fornecedores} veCusto={veCusto(s.papel)} />
    </>
  );
}
