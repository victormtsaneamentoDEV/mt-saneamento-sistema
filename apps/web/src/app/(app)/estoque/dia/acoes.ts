"use server";

import { revalidatePath } from "next/cache";
import { ehDataIso } from "@/lib/datas";
import { lancaEstoque } from "@/lib/papeis";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function conferirDia(_: { erro?: string; ok?: string }, form: FormData): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (!lancaEstoque(s.papel)) return { erro: "Só Estoque, Gerente ou Admin conferem o dia." };
  const dia = form.get("dia");
  if (!ehDataIso(dia)) return { erro: "Data inválida." };
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("conferir_dia", { dia, observacoes: String(form.get("observacoes") ?? "") || undefined });
  if (error) return { erro: "Não foi possível conferir. Tente de novo." };
  revalidatePath("/estoque/dia");
  return { ok: "Dia conferido." };
}
