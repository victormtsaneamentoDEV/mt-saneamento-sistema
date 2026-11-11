"use server";

import { revalidatePath } from "next/cache";
import { ESFORCOS_IA, MODELOS_IA } from "@/lib/ia/opcoes";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

/** Salva o modelo e o esforço da IA do orçamento (só admin — mesma regra do banco para configurações). */
export async function salvarConfigIa(_: unknown, fd: FormData): Promise<{ erro?: string; ok?: string }> {
  const s = await exigirSessaoAtiva();
  if (s.papel !== "admin") return { erro: "Só o administrador muda a configuração da IA." };
  const modelo = String(fd.get("modelo") ?? "");
  const esforco = String(fd.get("esforco") ?? "");
  if (!(modelo in MODELOS_IA)) return { erro: "Modelo inválido." };
  if (!(esforco in ESFORCOS_IA)) return { erro: "Esforço inválido." };
  const supabase = await clienteServidor();
  const { error } = await supabase.from("configuracoes").upsert([
    { chave: "ia_modelo", valor: modelo, descricao: "Modelo de IA do \"Montar com IA\" no orçamento" },
    { chave: "ia_esforco", valor: esforco, descricao: "Esforço de raciocínio da IA (low, medium, high, xhigh, max)" },
  ]);
  if (error) return { erro: "Não foi possível salvar." };
  revalidatePath("/mais/ia");
  return { ok: "Salvo. Vale para a próxima leitura de pedido." };
}
