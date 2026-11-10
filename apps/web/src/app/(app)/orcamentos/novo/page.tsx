import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Titulo } from "@/components/ui";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { FormNovoOrcamento } from "./form";

export const metadata: Metadata = { title: "Novo orçamento" };

export default async function Novo() {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas"].includes(s.papel)) redirect("/orcamentos");
  return (
    <>
      <Titulo voltar="/orcamentos">Novo orçamento</Titulo>
      <FormNovoOrcamento />
    </>
  );
}
