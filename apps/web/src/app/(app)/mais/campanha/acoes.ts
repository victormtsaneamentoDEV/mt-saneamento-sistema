"use server";

import { revalidatePath } from "next/cache";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

/** Atualiza a lista com os clientes novos (quem já está mantém o vendedor; descadastrados continuam fora). */
export async function atualizarLista(): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (s.papel !== "admin" && s.papel !== "gerente") return { erro: "Só Admin ou Gerente." };
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("montar_campanha_destinatarios");
  if (error) return { erro: "Não deu para atualizar a lista. Tente de novo." };
  revalidatePath("/mais/campanha");
  const total = (data ?? []).reduce((a, x) => a + Number(x.emails), 0);
  return { ok: `Lista atualizada: ${total} e-mails.` };
}
