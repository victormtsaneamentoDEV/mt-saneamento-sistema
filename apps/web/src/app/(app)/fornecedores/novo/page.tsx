import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Titulo } from "@/components/ui";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { FormFornecedor } from "../form";

export const metadata: Metadata = { title: "Novo fornecedor" };

export default async function NovoFornecedor() {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas", "estoque"].includes(s.papel)) redirect("/fornecedores");
  return (
    <>
      <Titulo voltar="/fornecedores">Novo fornecedor</Titulo>
      <FormFornecedor editavel />
    </>
  );
}
