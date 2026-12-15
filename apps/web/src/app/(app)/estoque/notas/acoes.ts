"use server";

import { revalidatePath } from "next/cache";
import { lerNotaCompra } from "@/lib/nfe";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

const PODE = ["admin", "gerente", "estoque"];
const MAX = 10 * 1024 * 1024;
const msg = (e: { message: string }) => e.message.replace(/^.*?ERROR:\s*/i, "");

export interface Linha {
  arquivo: string;
  ok: boolean;
  texto: string;
}

/** Importa vários XMLs de nota de compra: liga os itens aos produtos e preenche o NCM. */
export async function importarNotas(_: { linhas?: Linha[] }, fd: FormData): Promise<{ linhas?: Linha[]; erro?: string }> {
  const s = await exigirSessaoAtiva();
  if (!PODE.includes(s.papel)) return { erro: "Só Admin, Gerente e Estoque importam notas." };
  const arquivos = fd.getAll("xml").filter((f): f is File => f instanceof File && f.size > 0);
  if (!arquivos.length) return { erro: "Escolha os XMLs das notas." };
  const supabase = await clienteServidor();
  const linhas: Linha[] = [];
  for (const f of arquivos) {
    if (!/\.xml$/i.test(f.name) || f.size > MAX) {
      linhas.push({ arquivo: f.name, ok: false, texto: "Não é XML (ou é maior que 10 MB)." });
      continue;
    }
    const n = lerNotaCompra(await f.text());
    if ("erro" in n) {
      linhas.push({ arquivo: f.name, ok: false, texto: n.erro });
      continue;
    }
    const { data, error } = await supabase.rpc("registrar_nota_compra", {
      nota: {
        chave: n.chave,
        numero: n.numero,
        serie: n.serie,
        emitida_em: n.emitidaEm,
        fornecedor_doc: n.fornecedorDoc,
        fornecedor_nome: n.fornecedorNome,
        valor: n.valor,
      },
      itens: n.itens.map((i) => ({
        codigo: i.codigo,
        descricao: i.descricao,
        ncm: i.ncm,
        cfop: i.cfop,
        unidade: i.unidade,
        quantidade: i.quantidade,
        valor_unit: i.valorUnit,
        valor_total: i.valorTotal,
      })),
    });
    if (error) {
      linhas.push({ arquivo: f.name, ok: false, texto: msg(error) });
      continue;
    }
    const r = data as { itens: number; ligados: number; ncm_novos: number; ncm_diferente: number };
    linhas.push({
      arquivo: f.name,
      ok: true,
      texto: `NF ${n.numero} (${n.fornecedorNome ?? "?"}): ${r.ligados}/${r.itens} itens ligados, ${r.ncm_novos} NCM novo(s)${r.ncm_diferente ? `, ${r.ncm_diferente} com NCM diferente do cadastro` : ""}.`,
    });
  }
  revalidatePath("/estoque/notas");
  return { linhas };
}

/** Liga um item da nota ao produto pelo código do sistema. */
export async function ligarItem(fd: FormData): Promise<void> {
  const s = await exigirSessaoAtiva();
  if (!PODE.includes(s.papel)) return;
  const item = Number(fd.get("item"));
  const codigo = String(fd.get("codigo") ?? "").trim();
  if (!item || !codigo) return;
  const supabase = await clienteServidor();
  const { data: p } = await supabase.from("produtos").select("id").or(`codigo.eq.${codigo.replace(/[,()]/g, "")},codigo_sap.eq.${codigo.replace(/[,()]/g, "")}`).limit(1).maybeSingle();
  if (!p) return;
  await supabase.rpc("ligar_item_nota_compra", { item, produto: p.id });
  revalidatePath("/estoque/notas");
}

/** NCM à mão (produto sem nota). */
export async function definirNcm(fd: FormData): Promise<void> {
  const s = await exigirSessaoAtiva();
  if (!PODE.includes(s.papel)) return;
  const produto = String(fd.get("produto") ?? "");
  const ncm = String(fd.get("ncm") ?? "").replace(/\D/g, "");
  if (!produto || (ncm && ncm.length !== 8)) return;
  const supabase = await clienteServidor();
  await supabase.rpc("definir_ncm_produto", { produto, ncm });
  revalidatePath("/estoque/notas");
}

export async function definirNcmEntrada(fd: FormData): Promise<void> {
  const s = await exigirSessaoAtiva();
  if (!PODE.includes(s.papel)) return;
  const produto = String(fd.get("produto") ?? "");
  const ncm = String(fd.get("ncm") ?? "").replace(/\D/g, "");
  if (!produto || (ncm && ncm.length !== 8)) return;
  const supabase = await clienteServidor();
  await supabase.rpc("definir_ncm_entrada", { produto, ncm });
  revalidatePath("/estoque/notas");
}
