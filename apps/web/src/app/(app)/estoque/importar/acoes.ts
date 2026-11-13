"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { conferirPlanilhaEstoque, gravaCustoECadastro, importaPlanilhaEstoque, type Conferencia } from "@/lib/planilha-estoque";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export type EstadoConferencia = { erro?: string; conferencia?: Conferencia };

/** Passo 1: lê o arquivo e devolve a conferência (não grava nada). */
export async function conferirPlanilha(_: EstadoConferencia, form: FormData): Promise<EstadoConferencia> {
  const s = await exigirSessaoAtiva();
  if (!importaPlanilhaEstoque(s.papel)) return { erro: "Só Admin, Gerente ou Estoque importam a planilha do estoque." };
  const arquivo = form.get("arquivo");
  if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: "Escolha o arquivo da planilha (.xlsx)." };
  if (!/\.xlsx$/i.test(arquivo.name))
    return { erro: 'O arquivo precisa ser .xlsx. Se for .xls ou do Google Planilhas, salve/baixe como "Excel (.xlsx)".' };
  if (arquivo.size > 8 * 1024 * 1024) return { erro: "Arquivo grande demais (máximo 8 MB)." };
  try {
    return { conferencia: await conferirPlanilhaEstoque(Buffer.from(await arquivo.arrayBuffer()), arquivo.name, s.papel) };
  } catch (e) {
    return { erro: (e as Error).message || "Não consegui ler a planilha." };
  }
}

const Novo = z.object({
  codigo: z.string().max(60).nullable(),
  descricao: z.string().min(3).max(200),
  unidade: z.enum(["UN", "M", "MM"]),
  categoria: z.string().max(100).nullable(),
  dn: z.number().int().positive().max(3000).nullable(),
});
const Item = z.object({
  produtoId: z.string().uuid().nullable(),
  novo: Novo.nullable(),
  marcaId: z.number().int().positive().nullable(),
  contado: z.number().min(0).max(10_000_000).nullable(),
  custo: z.number().min(0).max(10_000_000).nullable(),
});
const Dados = z.object({ arquivo: z.string().min(1).max(200), hash: z.string().regex(/^[0-9a-f]{64}$/), itens: z.array(Item).min(1).max(5000) });

export type Resultado = {
  erro?: string;
  resumo?: { produtos_novos: number; ajustes_entrada: number; ajustes_saida: number; sem_diferenca: number; custos: number };
};

/** Passo 2: grava (tudo ou nada). O ajuste é calculado no banco na hora, contra o saldo de agora. */
export async function gravarPlanilha(dados: unknown): Promise<Resultado> {
  const s = await exigirSessaoAtiva();
  if (!importaPlanilhaEstoque(s.papel)) return { erro: "Só Admin, Gerente ou Estoque importam a planilha do estoque." };
  const d = Dados.safeParse(dados);
  if (!d.success) return { erro: "Dados da conferência inválidos. Leia a planilha de novo." };
  const pode = gravaCustoECadastro(s.papel);
  if (!pode && d.data.itens.some((i) => !i.produtoId)) return { erro: "Só o Admin ou o Gerente cadastram produto novo." };
  const itens = d.data.itens.map((i) => ({
    produto_id: i.produtoId,
    novo: i.produtoId ? null : i.novo,
    marca_id: i.contado === null ? null : i.marcaId,
    quantidade: i.contado,
    custo: pode ? i.custo : null,
  }));
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("importar_planilha_estoque", {
    arquivo: d.data.arquivo,
    hash: d.data.hash,
    itens: itens as never,
  });
  if (error) {
    if (/já foi importada|não pode|não aceita|sem marca|Só /.test(error.message)) return { erro: error.message };
    if (/produtos_codigo_key/.test(error.message)) return { erro: "Um dos códigos novos já existe no sistema. Confira a planilha." };
    return { erro: "A planilha não foi gravada (nada mudou). Tente de novo." };
  }
  revalidatePath("/estoque");
  revalidatePath("/estoque/importar");
  return { resumo: data as Resultado["resumo"] };
}
