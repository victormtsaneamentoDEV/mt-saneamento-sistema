"use server";

import { revalidatePath } from "next/cache";
import { ehAndamento } from "@/lib/documentos";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

const SITUACOES = ["NOVA", "INTERESSE", "DESCARTADA"] as const;

/** "Tenho interesse" / "Descartar" / "Voltar para novas". */
export async function marcarLicitacao(form: FormData): Promise<void> {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas"].includes(s.papel)) return;
  const id = Number(form.get("id"));
  const status = String(form.get("status"));
  if (!(id > 0) || !(SITUACOES as readonly string[]).includes(status)) return;
  const supabase = await clienteServidor();
  await supabase.rpc("marcar_licitacao", { lic: id, novo: status });
  revalidatePath("/licitacoes");
}

/** Andamento, lista de conferência e anotações da licitação (salvar já passa "Nova" para "Tenho interesse"). */
export async function salvarAcompanhamento(_: { erro?: string; ok?: string }, form: FormData): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas"].includes(s.papel)) return { erro: "Só Admin, Gerente e Vendas." };
  const id = Number(form.get("id"));
  if (!(id > 0)) return { erro: "Licitação inválida." };
  const andamento = String(form.get("andamento") ?? "");
  if (andamento && !ehAndamento(andamento)) return { erro: "Andamento inválido." };
  let checklist: Array<{ texto: string; feito: boolean }> = [];
  try {
    const bruto = JSON.parse(String(form.get("checklist") ?? "[]")) as unknown;
    if (!Array.isArray(bruto)) throw new Error();
    checklist = bruto
      .map((c) => ({ texto: String((c as { texto?: unknown }).texto ?? "").trim().slice(0, 300), feito: (c as { feito?: unknown }).feito === true }))
      .filter((c) => c.texto)
      .slice(0, 60);
  } catch {
    return { erro: "Lista inválida." };
  }
  const anotacoes = String(form.get("anotacoes") ?? "").trim().slice(0, 4000) || null;
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("salvar_acompanhamento_licitacao", {
    lic: id,
    novo_andamento: andamento || null,
    nova_checklist: checklist,
    novas_anotacoes: anotacoes,
  });
  if (error) return { erro: "Não deu para salvar. Tente de novo." };
  revalidatePath("/licitacoes");
  revalidatePath(`/licitacoes/${id}`);
  return { ok: "Salvo." };
}
