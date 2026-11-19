import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Titulo } from "@/components/ui";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { FormCliente } from "../form";

export const metadata: Metadata = { title: "Novo cliente" };

export default async function NovoCliente() {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas"].includes(s.papel)) redirect("/clientes");
  return (
    <>
      <Titulo voltar="/clientes">Novo cliente</Titulo>
      <p className="mb-3 text-sm text-texto-suave">
        Digite o CNPJ e toque em “Consultar CNPJ na Receita”: o número é copiado e o site da Receita abre em outra aba. Cole, confira e copie a
        razão social para cá.
      </p>
      <FormCliente editavel />
    </>
  );
}
