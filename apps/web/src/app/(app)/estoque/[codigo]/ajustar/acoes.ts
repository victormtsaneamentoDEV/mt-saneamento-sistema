"use server";

import { revalidatePath } from "next/cache";
import { normalizarMultiplicador } from "@mt-saneamento/regras";
import { lerQuantidade } from "@/lib/quantidade";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

type R = { erro?: string; ok?: string; codigo?: string };

/** Quem altera cadastro e valor (mesma regra do banco: produtos_alterar / custos_inserir). */
export async function podeEditarCadastro(papel: string) {
  return papel === "admin" || papel === "gerente" || papel === "vendas";
}

function revalidar(codigo: string) {
  revalidatePath(`/estoque/${encodeURIComponent(codigo)}`);
  revalidatePath(`/estoque/${encodeURIComponent(codigo)}/ajustar`);
  revalidatePath("/estoque");
}

export async function salvarCadastro(d: {
  produtoId: string;
  codigo: string;
  descricao: string;
  categoriaId: string;
  dn: string;
  pn: string;
  medida: string;
  unidade: string;
  estoqueMinimo: string;
  codigoSap: string;
  multiplicador: string;
  ipi: string;
  ativo: boolean;
  /** Em revisão: fica fora da lista do estoque (só em Pendências). */
  emRevisao: boolean;
}): Promise<R> {
  const s = await exigirSessaoAtiva();
  if (!(await podeEditarCadastro(s.papel)))
    return { erro: "Só Admin, Gerente ou Vendas alteram o cadastro." };
  const descricao = d.descricao.trim().replace(/\s+/g, " ").toUpperCase();
  if (descricao.length < 3) return { erro: "Escreva o nome do produto." };
  if (descricao.length > 200)
    return { erro: "Nome muito comprido (máximo 200 letras)." };
  const dn = d.dn.trim() ? Number(d.dn.trim()) : null;
  if (dn !== null && (!Number.isInteger(dn) || dn <= 0 || dn > 3000))
    return {
      erro: "DN precisa ser um número inteiro (ex.: 150) ou ficar vazio.",
    };
  const pn = d.pn.replace(/^\s*PN\s*/i, "").replace(/\s+/g, "") || null;
  if (pn !== null && !/^[0-9]+(\/[0-9]+)*$/.test(pn))
    return { erro: "PN: só números, ex.: 10, 16 ou 10/16 (ou vazio)." };
  const minimo = lerQuantidade(d.estoqueMinimo || "0");
  if (minimo === null || minimo < 0)
    return { erro: "Estoque mínimo inválido." };
  if (!["UN", "M", "MM"].includes(d.unidade))
    return { erro: "Unidade inválida." };
  if (d.unidade === "UN" && !Number.isInteger(minimo))
    return { erro: "Em UN o mínimo é um número inteiro." };
  const multDigitado = d.multiplicador.trim()
    ? lerQuantidade(d.multiplicador)
    : null;
  const multiplicador =
    multDigitado === null ? null : normalizarMultiplicador(multDigitado);
  if (
    d.multiplicador.trim() &&
    (multiplicador === null || multiplicador <= 0 || multiplicador > 10)
  ) {
    return {
      erro: "Multiplicador inválido (ex.: 2 ou 1,5). Vazio = usa o do orçamento.",
    };
  }
  const ipiPct = d.ipi.trim() ? lerQuantidade(d.ipi.replace("%", "")) : null;
  if (ipiPct === null || ipiPct < 0 || ipiPct > 50)
    return { erro: "IPI inválido (ex.: 3,25 ou 6,5 ou 0)." };
  const categoriaId = Number(d.categoriaId);
  if (!Number.isInteger(categoriaId) || categoriaId <= 0)
    return { erro: "Escolha a categoria." };

  const supabase = await clienteServidor();
  const { data: atual } = await supabase
    .from("produtos")
    .select("unidade")
    .eq("id", d.produtoId)
    .maybeSingle();
  if (!atual) return { erro: "Produto não encontrado." };
  if (atual.unidade !== d.unidade) {
    // Mudar a unidade de quem já tem lançamento muda o sentido das quantidades antigas (UN × M × MM).
    const { count } = await supabase
      .from("movimentos")
      .select("id", { count: "exact", head: true })
      .eq("produto_id", d.produtoId);
    if (count)
      return {
        erro: "Este produto já tem lançamentos: a unidade não pode mudar. Crie um produto novo na unidade certa.",
      };
  }
  const { data, error } = await supabase
    .from("produtos")
    .update({
      descricao,
      categoria_id: categoriaId,
      dn,
      pn,
      medida: d.medida.trim().toUpperCase() || (dn ? `DN ${dn}` : null),
      unidade: d.unidade,
      estoque_minimo: minimo,
      codigo_sap: d.codigoSap.trim() || null,
      multiplicador,
      aliquota_ipi: Math.round(ipiPct * 100) / 10000,
      ativo: d.ativo,
      em_revisao: d.emRevisao,
      ...(d.emRevisao ? {} : { obs_revisao: null }),
    })
    .eq("id", d.produtoId)
    .select("id, codigo");
  if (error || !data?.length)
    return { erro: "O cadastro não foi salvo. Tente de novo." };
  revalidar(d.codigo);
  // Com código SAP novo, o banco troca o código do produto pelo SAP: a tela vai para o endereço novo.
  const codigo = data[0]!.codigo;
  if (codigo !== d.codigo) revalidar(codigo);
  return { ok: codigo !== d.codigo ? `Cadastro salvo. O código do produto agora é ${codigo} (o SAP).` : "Cadastro salvo.", codigo };
}

/** Novo valor (custo com IPI). Não apaga o anterior: vira histórico, com o motivo e quem alterou. */
export async function novoValor(d: {
  produtoId: string;
  codigo: string;
  valor: string;
  motivo: string;
}): Promise<R> {
  const s = await exigirSessaoAtiva();
  if (!(await podeEditarCadastro(s.papel)))
    return { erro: "Só Admin, Gerente ou Vendas alteram o valor." };
  const valor = lerQuantidade(d.valor.replace(/^R\$\s*/i, ""));
  if (valor === null || valor <= 0)
    return { erro: "Digite o valor (ex.: 125,40)." };
  if (valor > 10_000_000) return { erro: "Valor muito alto: confira." };
  const motivo = d.motivo.trim();
  if (motivo.length < 3)
    return {
      erro: "Diga de onde veio o valor (ex.: tabela PAM 09/2026, orçamento CBI 5642).",
    };
  const supabase = await clienteServidor();
  const { error } = await supabase.from("custos").insert({
    produto_id: d.produtoId,
    custo_com_ipi: Math.round(valor * 100) / 100,
    fonte: `${motivo.slice(0, 200)} (alterado por ${s.nome})`,
  });
  if (error) return { erro: "O valor não foi salvo. Tente de novo." };
  revalidar(d.codigo);
  return { ok: "Valor atualizado." };
}

/** Corrigir saldo marca a marca: grava a diferença como ajuste (+/−) com o motivo (Admin, Gerente, Estoque). */
export async function corrigirSaldo(d: {
  produtoId: string;
  codigo: string;
  saldos: Array<{ marcaId: number; saldo: string }>;
  motivo: string;
}): Promise<R> {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "estoque"].includes(s.papel)) return { erro: "Só Admin, Gerente ou Estoque corrigem o saldo." };
  const motivo = d.motivo.trim();
  if (motivo.length < 3) return { erro: "Escreva o motivo (ex.: recontagem de 23/11)." };
  const saldos: Array<{ marca_id: number; saldo: number }> = [];
  for (const x of d.saldos) {
    const v = lerQuantidade(x.saldo.trim() || "0");
    if (v === null || v < 0) return { erro: "Saldo inválido: use 0 ou mais." };
    saldos.push({ marca_id: x.marcaId, saldo: v });
  }
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("corrigir_saldo", { produto: d.produtoId, saldos, motivo });
  if (error) return { erro: error.message };
  revalidar(d.codigo);
  revalidatePath("/estoque");
  return { ok: data ? `Saldo corrigido (${data} ${data === 1 ? "ajuste lançado" : "ajustes lançados"}).` : "Nada mudou: os saldos já eram esses." };
}
