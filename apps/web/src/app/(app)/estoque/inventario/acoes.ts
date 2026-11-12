"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { lancaEstoque } from "@/lib/papeis";
import { erroQuantidade, lerQuantidade } from "@/lib/quantidade";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

async function exigirEstoque() {
  const s = await exigirSessaoAtiva();
  if (!lancaEstoque(s.papel)) throw new Error("Só Estoque, Gerente ou Admin fazem inventário.");
  return s;
}

export async function criarInventario(_: { erro?: string }, form: FormData): Promise<{ erro?: string }> {
  await exigirEstoque();
  const titulo = String(form.get("titulo") ?? "").trim();
  const categoria = Number(form.get("categoria_id")) || null;
  if (!titulo) return { erro: "Dê um nome ao inventário (ex.: Válvulas do galpão 1)." };
  const supabase = await clienteServidor();
  const { data, error } = await supabase.from("inventarios").insert({ titulo, categoria_id: categoria }).select("id").single();
  if (error || !data) return { erro: "O inventário não foi criado. Tente de novo." };
  redirect(`/estoque/inventario/${data.id}`);
}

export interface ContagemMarca {
  marcaId: number;
  /** Texto digitado; vazio = não contado (remove a contagem). */
  quantidade: string;
}

export async function salvarContagem(dados: {
  inventarioId: number;
  produtoId: string;
  unidade: string;
  contagens: ContagemMarca[];
}): Promise<{ erro?: string; ok?: string }> {
  try {
    await exigirEstoque();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const preenchidas = dados.contagens.filter((c) => c.quantidade.trim() !== "");
  for (const c of preenchidas) {
    // Zero é uma contagem válida ("contei e não tem").
    if (lerQuantidade(c.quantidade) === 0) continue;
    const erro = erroQuantidade(c.quantidade, dados.unidade);
    if (erro) return { erro };
  }
  const supabase = await clienteServidor();
  const vazias = dados.contagens.filter((c) => c.quantidade.trim() === "").map((c) => c.marcaId);
  if (vazias.length) {
    const { error } = await supabase
      .from("inventario_contagens")
      .delete()
      .eq("inventario_id", dados.inventarioId)
      .eq("produto_id", dados.produtoId)
      .in("marca_id", vazias);
    if (error) return { erro: "Não deu para salvar. Confira se o inventário ainda está aberto." };
  }
  if (preenchidas.length) {
    const s = await exigirSessaoAtiva();
    const { error } = await supabase.from("inventario_contagens").upsert(
      preenchidas.map((c) => ({
        inventario_id: dados.inventarioId,
        produto_id: dados.produtoId,
        marca_id: c.marcaId,
        quantidade: lerQuantidade(c.quantidade)!,
        contado_por: s.usuarioId,
        contado_em: new Date().toISOString(),
      })),
    );
    if (error) return { erro: /fracionada/.test(error.message) ? "Produto em UN não aceita fração." : "Não foi possível salvar (o inventário ainda está aberto?)." };
  }
  revalidatePath(`/estoque/inventario/${dados.inventarioId}`);
  return { ok: "Salvo" };
}

export async function finalizarInventario(_: { erro?: string }, form: FormData): Promise<{ erro?: string }> {
  await exigirEstoque();
  const id = Number(form.get("id"));
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("finalizar_inventario", { inv: id });
  if (error) return { erro: error.message.replace(/^.*?:\s*/, "") || "Não deu para finalizar. Tente de novo." };
  revalidatePath("/estoque");
  revalidatePath("/");
  redirect(`/estoque/inventario/${id}?ok=1`);
}

export async function cancelarInventario(_: { erro?: string }, form: FormData): Promise<{ erro?: string }> {
  await exigirEstoque();
  const id = Number(form.get("id"));
  const supabase = await clienteServidor();
  const { data, error } = await supabase.from("inventarios").update({ status: "CANCELADO" }).eq("id", id).eq("status", "ABERTO").select("id");
  if (error || !data?.length) return { erro: "Não deu para cancelar. Tente de novo." };
  redirect("/estoque/inventario");
}
