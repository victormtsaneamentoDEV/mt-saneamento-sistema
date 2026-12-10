"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ehSituacao, ehTipo, ehTipoContato } from "@/lib/prospeccao";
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
  const dados: Linha = {
    nome,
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
    if (error) return { erro: dup(error.message) ? "Já existe esse nome nesse estado." : "Não deu para salvar. Tente de novo." };
    revalidatePath("/prospeccao");
    revalidatePath(`/prospeccao/${id}`);
    return { ok: "Salvo." };
  }
  const { data: nova, error } = await supabase.from("prospeccao").insert(dados).select("id").single();
  if (error || !nova) return { erro: error && dup(error.message) ? "Já existe esse nome nesse estado. Procure na lista." : "Não deu para salvar. Tente de novo." };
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
