import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Titulo } from "@/components/ui";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { FormProspeccao } from "../form";

export const metadata: Metadata = { title: "Novo na prospecção" };

export default async function NovaProspeccao() {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas"].includes(s.papel)) redirect("/");
  return (
    <>
      <Titulo voltar="/prospeccao">Novo na prospecção</Titulo>
      <FormProspeccao editavel />
    </>
  );
}
