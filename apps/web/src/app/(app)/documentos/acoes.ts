"use server";

import { revalidatePath } from "next/cache";
import { TIPOS_DOCUMENTO, ehChaveDocumento } from "@/lib/documentos";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

const BUCKET = "documentos-empresa";
const MAX_BYTES = 4 * 1024 * 1024; // a Vercel recebe até 4,5 MB por envio
const TIPOS_ARQUIVO: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };

const so = (v: FormDataEntryValue | null) => String(v ?? "").trim();
const data = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

async function exigirAcesso() {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas", "financeiro"].includes(s.papel)) throw new Error("Sem acesso aos documentos.");
  return s;
}

/**
 * Cadastrar (sem id) ou atualizar (com id) um documento. Com arquivo novo, sobe o PDF/imagem e apaga o antigo.
 * Certidão renovada = atualizar o mesmo documento (arquivo + validade nova); o aviso volta a valer.
 */
export async function salvarDocumento(_: { erro?: string; ok?: string }, fd: FormData): Promise<{ erro?: string; ok?: string }> {
  await exigirAcesso();
  const id = Number(fd.get("id")) || null;
  const tipo = so(fd.get("tipo"));
  if (!ehChaveDocumento(tipo)) return { erro: "Escolha o tipo do documento." };
  const nome = so(fd.get("nome")) || TIPOS_DOCUMENTO[tipo].nome;
  const emissao = data(so(fd.get("emissao")));
  const validade = data(so(fd.get("validade")));
  if (emissao && validade && validade < emissao) return { erro: "A validade está antes da emissão." };
  const arquivo = fd.get("arquivo");
  const temArquivo = arquivo instanceof File && arquivo.size > 0;
  if (!id && !temArquivo) return { erro: "Escolha o arquivo (PDF ou foto)." };

  const supabase = await clienteServidor();
  let novo: { arquivo: string; arquivo_nome: string; tamanho: number } | null = null;
  if (temArquivo) {
    const ext = TIPOS_ARQUIVO[arquivo.type];
    if (!ext) return { erro: "Arquivo tem de ser PDF, JPG ou PNG." };
    if (arquivo.size > MAX_BYTES) return { erro: "Arquivo acima de 4 MB. Diminua (ex.: ilovepdf.com → comprimir) e tente de novo." };
    const caminho = `${tipo}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const { error } = await supabase.storage.from(BUCKET).upload(caminho, arquivo, { contentType: arquivo.type, upsert: false });
    if (error) return { erro: "Não deu para enviar o arquivo. Tente de novo." };
    novo = { arquivo: caminho, arquivo_nome: arquivo.name.slice(0, 200), tamanho: arquivo.size };
  }

  const dados = { tipo, nome, emissao, validade, observacoes: so(fd.get("observacoes")) || null, ...(novo ?? {}) };
  if (id) {
    const { data: antes } = await supabase.from("documentos_empresa").select("arquivo").eq("id", id).maybeSingle();
    const { error } = await supabase.from("documentos_empresa").update(dados).eq("id", id);
    if (error) {
      if (novo) await supabase.storage.from(BUCKET).remove([novo.arquivo]);
      return { erro: "Não deu para salvar. Tente de novo." };
    }
    if (novo && antes?.arquivo) await supabase.storage.from(BUCKET).remove([antes.arquivo]);
  } else {
    const { error } = await supabase.from("documentos_empresa").insert(dados);
    if (error) {
      if (novo) await supabase.storage.from(BUCKET).remove([novo.arquivo]);
      return { erro: "Não deu para salvar. Tente de novo." };
    }
  }
  revalidatePath("/documentos");
  return { ok: id ? "Documento atualizado." : "Documento cadastrado." };
}

/** Apagar (Admin, Gerente e Financeiro — regra do banco). Apaga o arquivo junto. */
export async function apagarDocumento(fd: FormData): Promise<void> {
  const s = await exigirAcesso();
  if (!["admin", "gerente", "financeiro"].includes(s.papel)) return;
  const id = Number(fd.get("id"));
  if (!(id > 0)) return;
  const supabase = await clienteServidor();
  const { data: d } = await supabase.from("documentos_empresa").select("arquivo").eq("id", id).maybeSingle();
  const { error } = await supabase.from("documentos_empresa").delete().eq("id", id);
  if (!error && d?.arquivo) await supabase.storage.from(BUCKET).remove([d.arquivo]);
  revalidatePath("/documentos");
}
