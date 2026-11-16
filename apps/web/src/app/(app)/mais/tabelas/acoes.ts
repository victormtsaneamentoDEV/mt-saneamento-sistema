"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { lerLinhasXlsx } from "@mt-saneamento/importacao/ler-linhas";
import { lerTabelaPam } from "@mt-saneamento/importacao/tabela-pam";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export interface EstadoImportacao {
  erro?: string;
}

/** Importar tabela muda o custo de tudo: só o Admin (mesma regra do banco, migração 24). */
const PODE_IMPORTAR = new Set(["admin"]);

/** Recebe o .xlsx que a PAM manda, lê e grava tudo de uma vez (tudo ou nada). */
export async function importarTabela(
  _: EstadoImportacao,
  form: FormData,
): Promise<EstadoImportacao> {
  const s = await exigirSessaoAtiva();
  if (!PODE_IMPORTAR.has(s.papel))
    return { erro: "Só o Admin importa tabelas de preço." };

  const arquivo = form.get("arquivo");
  if (!(arquivo instanceof File) || arquivo.size === 0)
    return { erro: "Escolha o arquivo da tabela (.xlsx)." };
  if (!/\.xlsx$/i.test(arquivo.name))
    return {
      erro: 'O arquivo precisa ser .xlsx. Se veio .xls, abra no Excel e "Salvar como" .xlsx.',
    };
  if (arquivo.size > 8 * 1024 * 1024)
    return { erro: "Arquivo grande demais (máx. 8 MB)." };

  let tabela;
  try {
    const linhas = await lerLinhasXlsx(
      Buffer.from(await arquivo.arrayBuffer()),
    );
    tabela = lerTabelaPam(linhas, { arquivo: arquivo.name });
  } catch (e) {
    return { erro: (e as Error).message };
  }

  const supabase = await clienteServidor();
  const { data: id, error } = await supabase.rpc("importar_tabela_preco", {
    meta: tabela.meta as never,
    itens: tabela.itens as never,
  });
  if (error) {
    if (/já foi importada/.test(error.message))
      return { erro: error.message.replace(/^.*?(Esta tabela)/, "$1") };
    return { erro: "A tabela não foi gravada. Tente de novo." };
  }

  revalidatePath("/mais/tabelas");
  const q = new URLSearchParams({
    importada: "1",
    rejeitadas: String(tabela.rejeitadas.length),
    avisos: String(tabela.avisos.length),
  });
  redirect(`/mais/tabelas/${id}?${q}`);
}

export async function apagarTabela(
  _: EstadoImportacao,
  form: FormData,
): Promise<EstadoImportacao> {
  const s = await exigirSessaoAtiva();
  if (s.papel !== "admin") return { erro: "Só o Admin apaga tabela." };
  const id = Number(form.get("id"));
  const supabase = await clienteServidor();
  const { data, error } = await supabase
    .from("tabelas_preco")
    .delete()
    .eq("id", id)
    .select("id");
  if (error || !data?.length) return { erro: "Não foi possível apagar." };
  revalidatePath("/mais/tabelas");
  redirect("/mais/tabelas");
}

export interface EstadoCustos {
  erro?: string;
  ok?: string;
}

/** Grava como custo do estoque o preço da tabela vigente (CIF) para os produtos com o código PAM dela. Só o Admin. */
export async function aplicarCustosTabela(
  _: EstadoCustos,
  form: FormData,
): Promise<EstadoCustos> {
  const s = await exigirSessaoAtiva();
  if (s.papel !== "admin")
    return { erro: "Só o Admin atualiza o custo do estoque." };
  const id = Number(form.get("id"));
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("aplicar_custos_tabela", {
    tabela: id,
  });
  if (error)
    return {
      erro: /vigente|CIF/.test(error.message)
        ? error.message.replace(/^.*?(Só)/, "$1")
        : "Não foi possível atualizar os custos. Tente de novo.",
    };
  revalidatePath(`/mais/tabelas/${id}`);
  revalidatePath("/estoque");
  return {
    ok: `${data} ${data === 1 ? "custo atualizado" : "custos atualizados"}. O custo antigo fica no histórico de cada produto.`,
  };
}
