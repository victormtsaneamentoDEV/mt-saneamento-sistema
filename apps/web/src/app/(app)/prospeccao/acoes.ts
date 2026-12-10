"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { BASE_PUBLICA } from "@/lib/campanha/dados";
import { cartaoCatalogo } from "@/lib/campanha/email";
import { enviarEmails } from "@/lib/campanha/enviar";
import { emailApresentacao, ehSituacao, ehTipo, ehTipoContato } from "@/lib/prospeccao";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { Database } from "@/lib/supabase/tipos-banco";

type Linha = Database["public"]["Tables"]["prospeccao"]["Insert"];

const so = (v: FormDataEntryValue | null) => String(v ?? "").trim();
const ou = (v: FormDataEntryValue | null) => so(v) || null;

async function exigirVendas() {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas"].includes(s.papel)) throw new Error("Só Admin, Gerente e Vendas.");
  return s;
}

/** Cadastrar (sem id) ou alterar (com id). Nunca duplica: mesmo nome no mesmo estado (índice único no banco). */
export async function salvarProspeccao(_: { erro?: string; ok?: string }, fd: FormData): Promise<{ erro?: string; ok?: string }> {
  await exigirVendas();
  const id = Number(fd.get("id")) || null;
  const nome = so(fd.get("nome")).replace(/\s+/g, " ");
  if (nome.length < 2) return { erro: "Diga o nome do órgão/empresa." };
  const uf = so(fd.get("uf")).toUpperCase();
  if (uf && !/^[A-Z]{2}$/.test(uf)) return { erro: "UF com 2 letras (ex.: MT)." };
  const tipo = so(fd.get("tipo"));
  const situacao = so(fd.get("situacao")) || "A_CONTATAR";
  const prioridade = so(fd.get("prioridade")) || "B";
  if (!ehTipo(tipo) || !ehSituacao(situacao) || !["A", "B", "C"].includes(prioridade)) return { erro: "Tipo, situação ou prioridade inválidos." };
  const data = so(fd.get("proxima_data"));
  if (data && !/^\d{4}-\d{2}-\d{2}$/.test(data)) return { erro: "Data da próxima ação inválida." };
  const email = so(fd.get("email")).toLowerCase();
  if (email && !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) return { erro: "E-mail inválido (só um)." };
  const cnpj = so(fd.get("cnpj")).replace(/\D/g, "");
  if (cnpj && cnpj.length !== 14) return { erro: "CNPJ com 14 números." };
  const dados: Linha = {
    nome,
    cnpj: cnpj || null,
    tipo,
    uf: uf || null,
    cidade: ou(fd.get("cidade")),
    prioridade,
    situacao,
    contato_nome: ou(fd.get("contato_nome")),
    email: email || null,
    telefone: ou(fd.get("telefone")),
    site: ou(fd.get("site")),
    portal_compras: ou(fd.get("portal_compras")),
    produtos: ou(fd.get("produtos")),
    proxima_acao: ou(fd.get("proxima_acao")),
    proxima_data: data || null,
    observacoes: ou(fd.get("observacoes")),
  };
  const supabase = await clienteServidor();
  const dup = (m: string) => /duplicate|unique/i.test(m);
  if (id) {
    const { error } = await supabase.from("prospeccao").update(dados).eq("id", id);
    if (error) return { erro: dup(error.message) ? "Já existe esse nome nesse estado (ou esse CNPJ)." : "Não deu para salvar. Tente de novo." };
    revalidatePath("/prospeccao");
    revalidatePath(`/prospeccao/${id}`);
    return { ok: "Salvo." };
  }
  const { data: nova, error } = await supabase.from("prospeccao").insert(dados).select("id").single();
  if (error || !nova) return { erro: error && dup(error.message) ? "Já existe esse nome nesse estado (ou esse CNPJ). Procure na lista." : "Não deu para salvar. Tente de novo." };
  revalidatePath("/prospeccao");
  redirect(`/prospeccao/${nova.id}?ok=1`);
}

/** Registra um contato no histórico; pode já mudar a situação e marcar a próxima ação. */
export async function registrarContato(_: { erro?: string; ok?: string }, fd: FormData): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirVendas();
  const id = Number(fd.get("id"));
  const tipo = so(fd.get("tipo"));
  const resumo = so(fd.get("resumo"));
  if (!(id > 0) || !ehTipoContato(tipo)) return { erro: "Contato inválido." };
  if (!resumo) return { erro: "Escreva o que foi falado/feito." };
  const supabase = await clienteServidor();
  const { error } = await supabase.from("prospeccao_contatos").insert({ prospeccao_id: id, tipo, resumo, criado_por: s.usuarioId });
  if (error) return { erro: "Não deu para registrar. Tente de novo." };
  const mudar: Partial<Linha> = {};
  const situacao = so(fd.get("situacao"));
  if (situacao && ehSituacao(situacao)) mudar.situacao = situacao;
  const data = so(fd.get("proxima_data"));
  if (/^\d{4}-\d{2}-\d{2}$/.test(data)) mudar.proxima_data = data;
  const acao = so(fd.get("proxima_acao"));
  if (acao) mudar.proxima_acao = acao;
  if (Object.keys(mudar).length) await supabase.from("prospeccao").update(mudar).eq("id", id);
  revalidatePath("/prospeccao");
  revalidatePath(`/prospeccao/${id}`);
  return { ok: "Contato registrado." };
}

/** Ao abrir o e-mail de apresentação: fica no histórico e "a contatar" passa para "contatado". */
export async function registrarEmailApresentacao(id: number): Promise<void> {
  const s = await exigirVendas();
  if (!(id > 0)) return;
  const supabase = await clienteServidor();
  await supabase.from("prospeccao_contatos").insert({ prospeccao_id: id, tipo: "EMAIL", resumo: "E-mail de apresentação aberto para envio", criado_por: s.usuarioId });
  await supabase.from("prospeccao").update({ situacao: "CONTATADO" }).eq("id", id).eq("situacao", "A_CONTATAR");
  revalidatePath("/prospeccao");
  revalidatePath(`/prospeccao/${id}`);
}

/** Apagar (Admin/Gerente — regra do banco). */
export async function apagarProspeccao(fd: FormData): Promise<void> {
  const s = await exigirVendas();
  if (!["admin", "gerente"].includes(s.papel)) return;
  const id = Number(fd.get("id"));
  if (!(id > 0)) return;
  const supabase = await clienteServidor();
  await supabase.from("prospeccao").delete().eq("id", id);
  revalidatePath("/prospeccao");
  redirect("/prospeccao");
}

/** Grupo em Cco aberto no e-mail de quem envia: registra no histórico de cada um e "a contatar" vira "contatado". */
export async function registrarLote(ids: number[]): Promise<void> {
  const s = await exigirVendas();
  const lista = [...new Set(ids.filter((i) => Number.isInteger(i) && i > 0))].slice(0, 100);
  if (!lista.length) return;
  const supabase = await clienteServidor();
  await supabase
    .from("prospeccao_contatos")
    .insert(lista.map((id) => ({ prospeccao_id: id, tipo: "EMAIL", resumo: "Apresentação enviada em lote (e-mail do vendedor, Cco)", criado_por: s.usuarioId })));
  await supabase.from("prospeccao").update({ situacao: "CONTATADO" }).in("id", lista).eq("situacao", "A_CONTATAR");
  revalidatePath("/prospeccao");
}

const LIMITE_DIA = 90;
const RESUMO_SISTEMA = "Apresentação enviada pelo sistema";
const escapar = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Um e-mail para cada (serviço de e-mail do sistema), com "sair da lista"; até 90 por dia somando a campanha mensal. */
export async function enviarLoteSistema(_: { erro?: string; ok?: string }, fd: FormData): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirVendas();
  if (!process.env.RESEND_API_KEY) return { erro: "O serviço de e-mail do sistema ainda não está ligado." };
  const ids = String(fd.get("ids") ?? "")
    .split(",")
    .map(Number)
    .filter((i) => Number.isInteger(i) && i > 0);
  const supabase = await clienteServidor();
  const inicio = new Date(Date.now() - 4 * 3_600_000).toISOString().slice(0, 10) + "T04:00:00Z";
  const [{ count: daCampanha }, { count: daProspeccao }] = await Promise.all([
    supabase.from("campanha_envios").select("id", { count: "exact", head: true }).gte("enviado_em", inicio),
    supabase.from("prospeccao_contatos").select("id", { count: "exact", head: true }).gte("criado_em", inicio).like("resumo", `${RESUMO_SISTEMA}%`),
  ]);
  const sobra = LIMITE_DIA - (daCampanha ?? 0) - (daProspeccao ?? 0);
  if (sobra <= 0) return { erro: `Hoje já foram ${LIMITE_DIA} e-mails (limite do plano grátis). Continue amanhã.` };
  const { data: alvos } = await supabase
    .from("prospeccao")
    .select("id, email, token")
    .in("id", ids.slice(0, 500))
    .not("email", "is", null)
    .is("descadastrado_em", null)
    .neq("situacao", "SEM_INTERESSE");
  const vistos = new Set<string>();
  const fila = (alvos ?? []).filter((a) => a.email && !vistos.has(a.email.toLowerCase()) && vistos.add(a.email.toLowerCase())).slice(0, sobra);
  if (!fila.length) return { erro: "Ninguém para enviar (sem e-mail ou saiu da lista)." };
  const { data: eu } = await supabase.from("perfis").select("nome, celular, email, proposta_nome, proposta_celular, proposta_email").eq("id", s.usuarioId).maybeSingle();
  const responder = eu?.proposta_email || eu?.email || s.email;
  const texto = emailApresentacao({ nome: eu?.proposta_nome || eu?.nome || s.nome, celular: eu?.proposta_celular || eu?.celular, email: responder });
  const resultado = await enviarEmails(
    fila.map((a) => {
      const sair = `${BASE_PUBLICA}/descadastrar/${a.token}`;
      const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#262B32"><img src="${BASE_PUBLICA}/logo.png" width="150" alt="MT Saneamento" style="display:block;height:auto;margin-bottom:12px">${texto.corpo
        .replace(/\n\nNosso catálogo de produtos: \S+/, "")
        .split("\n\n")
        .map((par) => `<p>${escapar(par).replace(/\n/g, "<br>").replace(/(https?:\/\/\S+)/g, '<a href="$1">$1</a>')}</p>`)
        .join("")}${cartaoCatalogo(BASE_PUBLICA)}<p style="font-size:12px;color:#6b7280;margin-top:16px">Não quer mais receber? <a href="${sair}">Sair da lista</a>.</p></div>`;
      return {
        para: a.email!,
        assunto: texto.assunto,
        html,
        texto: `${texto.corpo}\n\nNão quer mais receber? Sair da lista: ${sair}`,
        responderPara: responder ?? undefined,
        linkDescadastro: sair,
      };
    }),
  );
  const ok = new Set(resultado.filter((r) => r.ok).map((r) => r.para));
  const enviados = fila.filter((a) => ok.has(a.email!));
  if (enviados.length) {
    await supabase
      .from("prospeccao_contatos")
      .insert(enviados.map((a) => ({ prospeccao_id: a.id, tipo: "EMAIL", resumo: `${RESUMO_SISTEMA} (responder para ${responder})`, criado_por: s.usuarioId })));
    await supabase.from("prospeccao").update({ situacao: "CONTATADO" }).in("id", enviados.map((a) => a.id)).eq("situacao", "A_CONTATAR");
  }
  revalidatePath("/prospeccao");
  const falhas = resultado.length - enviados.length;
  if (!enviados.length) return { erro: `Não foi: ${resultado[0]?.erro ?? "erro no serviço de e-mail"}` };
  return { ok: `Enviados ${enviados.length}${falhas ? ` (${falhas} falharam)` : ""}. ${ids.length > enviados.length ? "O resto vai amanhã (limite por dia)." : ""}` };
}
