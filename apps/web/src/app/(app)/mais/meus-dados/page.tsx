import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Titulo } from "@/components/ui";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { FormMeusDados } from "./form";

export const metadata: Metadata = { title: "Meus dados da proposta" };
export const dynamic = "force-dynamic";

export default async function MeusDados() {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas"].includes(s.papel)) redirect("/mais");
  const supabase = await clienteServidor();
  const { data: p } = await supabase
    .from("perfis")
    .select("nome, email, celular, proposta_nome, proposta_celular, proposta_email, proposta_modelo, proposta_numero_inicial")
    .eq("id", s.usuarioId)
    .single();
  return (
    <>
      <Titulo voltar="/mais">Meus dados da proposta</Titulo>
      <p className="mb-4 text-sm text-texto-suave">
        Todos usam o mesmo modelo de proposta; o que muda são estes dados, que saem no PDF em “VENDEDOR / CELULAR / E-MAIL”. Sua numeração começa depois do nº {p?.proposta_numero_inicial ?? 0} (o Admin ajusta em Usuários).
      </p>
      <FormMeusDados
        nome={p?.proposta_nome ?? p?.nome ?? ""}
        celular={p?.proposta_celular ?? p?.celular ?? ""}
        email={p?.proposta_email ?? ""}
      />
    </>
  );
}
