import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { Aviso, Titulo } from "@/components/ui";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { excluirFornecedor } from "../acoes";
import { FormFornecedor } from "../form";

export const metadata: Metadata = { title: "Fornecedor" };
export const dynamic = "force-dynamic";

const digitos = (t: string | null) => (t ?? "").replace(/\D/g, "");

export default async function Fornecedor({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ novo?: string }> }) {
  const s = await exigirSessaoAtiva();
  const id = Number((await params).id);
  const novo = (await searchParams).novo === "1";
  const supabase = await clienteServidor();
  const { data: f } = await supabase.from("fornecedores").select("*").eq("id", id).is("excluido_em", null).maybeSingle();
  if (!f) notFound();
  const edita = ["admin", "gerente", "vendas", "estoque"].includes(s.papel);
  const cel = digitos(f.celular);
  const tel = digitos(f.telefone);
  const botao = "inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-borda bg-superficie px-3 text-sm font-semibold hover:bg-superficie-2";
  return (
    <>
      <Titulo voltar="/fornecedores">{f.nome}</Titulo>
      {novo ? <Aviso tipo="ok">Fornecedor cadastrado.</Aviso> : null}
      <div className="mb-5 mt-3 flex flex-wrap gap-2">
        {cel.length >= 10 ? (
          <a className={botao} href={`https://wa.me/55${cel}`} target="_blank" rel="noopener">
            <MessageCircle className="size-4" aria-hidden /> WhatsApp
          </a>
        ) : null}
        {(tel || cel).length >= 10 ? (
          <a className={botao} href={`tel:+55${tel || cel}`}>
            <Phone className="size-4" aria-hidden /> Ligar
          </a>
        ) : null}
        {f.email ? (
          <a className={botao} href={`mailto:${f.email}`}>
            <Mail className="size-4" aria-hidden /> E-mail
          </a>
        ) : null}
      </div>
      <FormFornecedor f={f} editavel={edita} />
      {["admin", "gerente"].includes(s.papel) ? (
        <form action={excluirFornecedor} className="mt-6">
          <input type="hidden" name="id" value={f.id} />
          <button className="text-sm font-medium text-red-600">Tirar fornecedor da lista</button>
        </form>
      ) : null}
    </>
  );
}
