import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Aviso, Painel, Titulo } from "@/components/ui";
import { dataHora, moeda } from "@/lib/formato";
import { NOME_ORIGEM, SITUACOES, TIPOS, TIPOS_CONTATO, dataCurta, emailApresentacao, roteiroLigacao, telefonesDaFicha } from "@/lib/prospeccao";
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
  const [{ data: p }, { data: contatos }, { data: eu }, { data: registros }] = await Promise.all([
    supabase.from("prospeccao").select("*").eq("id", id).maybeSingle(),
    supabase.from("prospeccao_contatos").select("id, tipo, resumo, criado_em, criado_por").eq("prospeccao_id", id).order("criado_em", { ascending: false }),
    supabase.from("perfis").select("nome, celular, email, proposta_nome, proposta_celular, proposta_email").eq("id", s.usuarioId).maybeSingle(),
    supabase.from("captacao_registros").select("id, tipo, orgao, municipio, uf, objeto, valor, data, itens").eq("prospeccao_id", id).order("data", { ascending: false }).limit(30),
  ]);
  const editais = (registros ?? []).filter((r) => r.tipo === "EDITAL").map((r) => r.id);
  const { data: ganhadores } = editais.length
    ? await supabase.from("licitacao_resultados").select("numero_controle, item, descricao, quantidade, unidade, valor_unitario, fornecedor").in("numero_controle", editais).limit(200)
    : { data: [] };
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

  const fones = telefonesDaFicha(p.telefone);
  const ultimo = registros?.[0];
  const comprou = ultimo ? String(ultimo.objeto ?? "").slice(0, 120).toLowerCase() : null;
  const roteiro = roteiroLigacao(p.tipo, comprou);
  const msgWhats = encodeURIComponent(`${roteiro[0]} Posso enviar nossa apresentação e o catálogo?`);

  return (
    <>
      <Titulo voltar="/prospeccao" subtitulo={[TIPOS[p.tipo as keyof typeof TIPOS], [p.cidade, p.uf].filter(Boolean).join("/"), SITUACOES[p.situacao as keyof typeof SITUACOES]].filter(Boolean).join(" · ")}>
        {p.nome}
      </Titulo>
      <p className="-mt-2 mb-4 text-xs text-texto-suave">
        {NOME_ORIGEM[p.origem] ?? p.origem}
        {p.cnpj ? ` · CNPJ ${p.cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5")}` : ""}
        {p.descadastrado_em ? " · pediu para sair da lista de e-mails" : ""}
      </p>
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

      <Painel titulo="Ligar ou WhatsApp" className="mb-4">
        <div className="space-y-3 p-4 md:p-[18px]">
          {fones.length ? (
            <div className="flex flex-wrap gap-2">
              {fones.map((f) => (
                <span key={f.tel} className="flex flex-wrap gap-2">
                  <a href={`tel:${f.tel}`} className="inline-flex min-h-11 items-center rounded-lg border border-borda px-4 text-sm font-semibold text-marca">
                    Ligar {f.exibir}
                  </a>
                  <a href={`${f.whatsapp}?text=${msgWhats}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-lg border border-borda px-4 text-sm font-semibold text-marca">
                    WhatsApp
                  </a>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-texto-suave">
              Sem telefone válido na ficha{p.telefone ? ` (${p.telefone})` : ""}. {p.site ? "Procure o telefone no site em Dados." : "Preencha em Dados."}
            </p>
          )}
          <details className="rounded-[10px] border border-borda p-3">
            <summary className="cursor-pointer text-sm font-semibold">Roteiro da ligação</summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
              {roteiro.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ol>
          </details>
          <p className="text-xs text-texto-suave">Depois da ligação, registre o que foi conversado em “Registrar contato”.</p>
        </div>
      </Painel>

      {registros?.length ? (
        <Painel titulo={p.origem === "PNCP_CONSTRUTORA" ? "Obras que ganhou (PNCP)" : "Compras encontradas no PNCP"} extra={`${p.compras_qtd}× · ${moeda(p.compras_valor)}`} className="mb-4">
          <div className="divide-y divide-borda">
            {registros.map((r) => {
              const itens = Array.isArray(r.itens) ? (r.itens as Array<{ numero?: number; descricao?: string; quantidade?: number; unidade?: string; valor?: number }>) : [];
              const deste = (ganhadores ?? []).filter((g) => g.numero_controle === r.id);
              return (
                <div key={r.id} className="space-y-1 px-4 py-3 md:px-[18px]">
                  <p className="text-xs text-texto-suave">
                    {dataCurta(r.data)} · {r.valor ? moeda(r.valor) : "valor não informado"}
                    {r.tipo === "OBRA" ? ` · contratante: ${r.orgao} (${[r.municipio, r.uf].filter(Boolean).join("/")})` : ""}
                  </p>
                  <p className="line-clamp-3 text-sm">{r.objeto}</p>
                  {itens.slice(0, 6).map((i, k) => (
                    <p key={k} className="text-xs text-texto-suave">
                      {i.quantidade} {i.unidade} · {i.descricao?.slice(0, 120)}
                      {i.valor ? ` · estimado ${moeda(i.valor)}` : ""}
                    </p>
                  ))}
                  {deste.map((g) => (
                    <p key={`${g.item}-${g.fornecedor}`} className="text-xs font-medium">
                      Item {g.item} ganho por {g.fornecedor} a {moeda(g.valor_unitario)}/{g.unidade || "un"}
                    </p>
                  ))}
                </div>
              );
            })}
          </div>
        </Painel>
      ) : null}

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
