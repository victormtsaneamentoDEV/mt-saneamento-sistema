"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { validarCnpj } from "@mt-saneamento/regras";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { Database } from "@/lib/supabase/tipos-banco";

type NovoFornecedor = Database["public"]["Tables"]["fornecedores"]["Insert"];

const so = (v: FormDataEntryValue | null) => String(v ?? "").trim();

/** Quem cadastra e altera fornecedores (igual ao banco): Admin, Gerente, Vendas e Estoque. */
export async function podeEditarFornecedores(): Promise<boolean> {
  const s = await exigirSessaoAtiva();
  return ["admin", "gerente", "vendas", "estoque"].includes(s.papel);
}

const MAIUSCULAS = ["nome", "contato", "telefone", "celular", "cidade", "materiais", "marcas", "condicoes", "observacoes"] as const;

/** Cadastrar (sem id) ou alterar (com id). Nome e CNPJ nunca duplicam (conferência + índice único no banco). */
export async function salvarFornecedor(_: { erro?: string; ok?: string }, form: FormData): Promise<{ erro?: string; ok?: string }> {
  if (!(await podeEditarFornecedores())) return { erro: "Só Admin, Gerente, Vendas e Estoque cadastram fornecedores." };
  const id = Number(form.get("id")) || null;
  const dados: Record<string, string | null> = {};
  for (const c of MAIUSCULAS) dados[c] = so(form.get(c)).toLocaleUpperCase("pt-BR") || null;
  dados.email = so(form.get("email")).toLowerCase() || null;
  dados.site = so(form.get("site")) || null;
  if (!dados.nome) return { erro: "O nome do fornecedor é obrigatório." };
  const doc = so(form.get("documento")).replace(/\D/g, "");
  if (doc && !(doc.length === 14 ? validarCnpj(doc) : doc.length === 11)) return { erro: "CNPJ/CPF inválido. Confira os números." };
  dados.documento = doc || null;
  const uf = so(form.get("uf")).toUpperCase();
  if (uf && !/^[A-Z]{2}$/.test(uf)) return { erro: "UF com 2 letras (ex.: SP)." };
  dados.uf = uf || null;

  const supabase = await clienteServidor();
  let q = supabase.from("fornecedores").select("id, nome, documento").is("excluido_em", null);
  q = doc ? q.or(`documento.eq.${doc},nome.ilike.${dados.nome.replace(/[%_,()]/g, "")}`) : q.ilike("nome", dados.nome.replace(/[%_,()]/g, ""));
  const { data: iguais } = await q;
  const outro = (iguais ?? []).find((f) => f.id !== id);
  if (outro) return { erro: `Já existe esse fornecedor: ${outro.nome}.` };
  const erroDup = (m: string) => (/duplicate|unique/.test(m) ? "Já existe fornecedor com esse nome ou CNPJ." : "Não deu para salvar. Tente de novo.");
  if (id) {
    const { error } = await supabase
      .from("fornecedores")
      .update({ ...(dados as Partial<NovoFornecedor>), atualizado_em: new Date().toISOString() })
      .eq("id", id);
    if (error) return { erro: erroDup(error.message) };
    revalidatePath("/fornecedores");
    revalidatePath(`/fornecedores/${id}`);
    return { ok: "Salvo." };
  }
  const { data, error } = await supabase.from("fornecedores").insert(dados as unknown as NovoFornecedor).select("id").single();
  if (error) return { erro: erroDup(error.message) };
  revalidatePath("/fornecedores");
  redirect(`/fornecedores/${data.id}?novo=1`);
}

/** Tirar da lista (só Admin/Gerente). Fica guardado no banco (excluido_em). */
export async function excluirFornecedor(form: FormData): Promise<void> {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente"].includes(s.papel)) return;
  const id = Number(form.get("id"));
  if (!(id > 0)) return;
  const supabase = await clienteServidor();
  await supabase.from("fornecedores").update({ excluido_em: new Date().toISOString() }).eq("id", id);
  revalidatePath("/fornecedores");
  redirect("/fornecedores");
}
