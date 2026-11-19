"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { validarCnpj } from "@mt-saneamento/regras";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { Database } from "@/lib/supabase/tipos-banco";

type NovoCliente = Database["public"]["Tables"]["clientes"]["Insert"];

const so = (v: FormDataEntryValue | null) => String(v ?? "").trim();

/** Quem cadastra e altera clientes (igual à regra do banco): Admin, Gerente e Vendas. */
export async function podeEditarClientes(): Promise<boolean> {
  const s = await exigirSessaoAtiva();
  return ["admin", "gerente", "vendas"].includes(s.papel);
}

const CAMPOS = ["razao_social", "fantasia", "ie", "contato", "telefone", "celular", "email", "endereco", "bairro", "cidade", "cep"] as const;

/** Cadastrar (sem id) ou alterar (com id) um cliente. Nunca duplica CNPJ/CPF (índice único no banco). */
export async function salvarCliente(_: { erro?: string; ok?: string }, form: FormData): Promise<{ erro?: string; ok?: string }> {
  if (!(await podeEditarClientes())) return { erro: "Só Vendas, Gerente e Admin cadastram clientes." };
  const id = Number(form.get("id")) || null;
  const dados: Record<string, string | boolean | null> = {};
  for (const c of CAMPOS) {
    const v = so(form.get(c));
    // Tudo em MAIÚSCULAS (padrão do sistema), menos o e-mail.
    dados[c] = v ? (c === "email" ? v.toLowerCase() : v.toLocaleUpperCase("pt-BR")) : null;
  }
  if (!dados.razao_social) return { erro: "Razão social é obrigatória." };
  const doc = so(form.get("documento")).replace(/\D/g, "");
  if (doc && !(doc.length === 14 ? validarCnpj(doc) : doc.length === 11)) return { erro: "CNPJ/CPF inválido. Confira os números." };
  dados.documento = doc || null;
  const uf = so(form.get("uf")).toUpperCase();
  if (uf && !/^[A-Z]{2}$/.test(uf)) return { erro: "UF com 2 letras (ex.: MT)." };
  dados.uf = uf || null;
  const contrib = so(form.get("contribuinte_icms"));
  dados.contribuinte_icms = contrib === "sim" ? true : contrib === "nao" ? false : null;

  const supabase = await clienteServidor();
  if (doc) {
    let q = supabase.from("clientes").select("id, razao_social").eq("documento", doc).is("excluido_em", null);
    if (id) q = q.neq("id", id);
    const { data: outro } = await q.maybeSingle();
    if (outro) return { erro: `Já existe cliente com esse CNPJ/CPF: ${outro.razao_social}.` };
  }
  if (id) {
    const { error } = await supabase.from("clientes").update(dados as Partial<NovoCliente>).eq("id", id);
    if (error) return { erro: /duplicate|unique/.test(error.message) ? "Já existe cliente com esse CNPJ/CPF." : "Não deu para salvar. Tente de novo." };
    revalidatePath("/clientes");
    revalidatePath(`/clientes/${id}`);
    return { ok: "Salvo." };
  }
  const { data, error } = await supabase
    .from("clientes")
    .insert(dados as unknown as NovoCliente)
    .select("id")
    .single();
  if (error) return { erro: /duplicate|unique/.test(error.message) ? "Já existe cliente com esse CNPJ/CPF." : "O cliente não foi cadastrado. Tente de novo." };
  revalidatePath("/clientes");
  redirect(`/clientes/${data.id}?novo=1`);
}

/** "Novo orçamento para este cliente": cria o orçamento já com o cliente (mesma função do Novo orçamento). */
export async function orcamentoParaCliente(form: FormData): Promise<void> {
  if (!(await podeEditarClientes())) return;
  const cliente = Number(form.get("cliente_id"));
  if (!(cliente > 0)) return;
  const supabase = await clienteServidor();
  const { data: id } = await supabase.rpc("criar_orcamento", { cliente });
  if (id) redirect(`/orcamentos/${id}`);
}
