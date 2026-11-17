"use server";

import { revalidatePath } from "next/cache";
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
