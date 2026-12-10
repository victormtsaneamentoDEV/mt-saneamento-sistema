import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Aviso, Painel, Titulo } from "@/components/ui";
import { dataHora } from "@/lib/formato";
import { SITUACOES, TIPOS, TIPOS_CONTATO, emailApresentacao } from "@/lib/prospeccao";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { apagarProspeccao } from "../acoes";
import { BotaoEmailApresentacao, CopiarTexto, FormContato, FormProspeccao } from "../form";

export const metadata: Metadata = { title: "Prospecção" };
export const dynamic = "force-dynamic";

export default async function FichaProspeccao({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> }) {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas"].includes(s.papel)) redirect("/");
  const id = Number((await params).id);
  if (!(id > 0)) notFound();
  const sp = await searchParams;
  const supabase = await clienteServidor();
  const [{ data: p }, { data: contatos }, { data: eu }] = await Promise.all([
    supabase.from("prospeccao").select("*").eq("id", id).maybeSingle(),
    supabase.from("prospeccao_contatos").select("id, tipo, resumo, criado_em, criado_por").eq("prospeccao_id", id).order("criado_em", { ascending: false }),
    supabase.from("perfis").select("nome, celular, email, proposta_nome, proposta_celular, proposta_email").eq("id", s.usuarioId).maybeSingle(),
  ]);
  if (!p) notFound();
  const ids = [...new Set((contatos ?? []).map((c) => c.criado_por).filter(Boolean) as string[])];
  const { data: pessoas } = ids.length ? await supabase.from("perfis").select("id, nome").in("id", ids) : { data: [] };
  const nomeDe = new Map((pessoas ?? []).map((x) => [x.id, x.nome]));
  // Assinatura = "Meus dados da proposta" (cai no cadastro do usuário se não tiver).
  const email = emailApresentacao({
    nome: eu?.proposta_nome || eu?.nome || s.nome,
    celular: eu?.proposta_celular || eu?.celular,
    email: eu?.proposta_email || eu?.email || s.email,
  });

  return (
    <>
      <Titulo voltar="/prospeccao" subtitulo={[TIPOS[p.tipo as keyof typeof TIPOS], [p.cidade, p.uf].filter(Boolean).join("/"), SITUACOES[p.situacao as keyof typeof SITUACOES]].filter(Boolean).join(" · ")}>
        {p.nome}
      </Titulo>
      {sp.ok ? (
        <div className="mb-4">
          <Aviso tipo="ok">Cadastrado.</Aviso>
        </div>
      ) : null}

      <Painel titulo="Apresentação da MT" className="mb-4">
        <div className="space-y-2 p-4 md:p-[18px]">
          {p.email ? (
            <BotaoEmailApresentacao id={p.id} para={p.email} assunto={email.assunto} corpo={email.corpo} />
          ) : (
            <p className="text-sm text-texto-suave">Sem e-mail de compras cadastrado. Preencha abaixo para enviar a apresentação, ou copie o texto para o WhatsApp/portal.</p>
          )}
          <CopiarTexto texto={`${email.assunto}\n\n${email.corpo}`} />
          <p className="text-xs text-texto-suave">O e-mail abre pronto no seu programa de e-mail (com a sua assinatura de “Meus dados da proposta”); confira e envie. Fica registrado no histórico.</p>
        </div>
      </Painel>

      <Painel titulo="Registrar contato" className="mb-4">
        <FormContato id={p.id} situacao={p.situacao} />
      </Painel>

      <Painel titulo="Histórico" extra={`${contatos?.length ?? 0}`} className="mb-4">
        <div className="divide-y divide-borda">
          {(contatos ?? []).map((c) => (
            <div key={c.id} className="px-4 py-3 md:px-[18px]">
              <p className="text-xs text-texto-suave">
                {dataHora(c.criado_em)} · {TIPOS_CONTATO[c.tipo as keyof typeof TIPOS_CONTATO] ?? c.tipo}
                {c.criado_por ? ` · ${nomeDe.get(c.criado_por) ?? ""}` : ""}
              </p>
              <p className="whitespace-pre-line text-sm">{c.resumo}</p>
            </div>
          ))}
          {!contatos?.length ? <p className="px-4 py-6 text-center text-sm text-texto-suave">Nenhum contato registrado ainda.</p> : null}
        </div>
      </Painel>

      <h2 className="mb-2 text-[17px] font-semibold">Dados</h2>
      <FormProspeccao p={p} editavel />

      {["admin", "gerente"].includes(s.papel) ? (
        <form action={apagarProspeccao} className="mt-4">
          <input type="hidden" name="id" value={p.id} />
          <button className="min-h-11 w-full rounded-lg border border-borda bg-superficie text-sm font-semibold text-perigo">Apagar da prospecção</button>
        </form>
      ) : null}
    </>
  );
}
