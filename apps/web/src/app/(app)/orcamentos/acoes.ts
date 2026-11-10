"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { aplicarRegraK7paraK9, calcularPrecoItem, validarCnpj } from "@mt-saneamento/regras";
import { lerQuantidade } from "@/lib/quantidade";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { Database } from "@/lib/supabase/tipos-banco";

type AtualizaOrcamento = Database["public"]["Tables"]["orcamentos"]["Update"];
type AtualizaCliente = Database["public"]["Tables"]["clientes"]["Update"];

const VENDE = new Set(["admin", "gerente", "vendas"]);

async function exigirVendas() {
  const s = await exigirSessaoAtiva();
  if (!VENDE.has(s.papel)) throw new Error("Só Vendas, Gerente e Admin mexem em orçamentos.");
  return s;
}

const so = (v: FormDataEntryValue | null) => String(v ?? "").trim();

/* ------------------------------------------------ Clientes ------------------------------------------------ */

export interface ClienteBusca {
  id: number;
  razao_social: string;
  documento: string | null;
  cidade: string | null;
  uf: string | null;
  contato: string | null;
}

export async function buscarClientes(termo: string): Promise<ClienteBusca[]> {
  await exigirSessaoAtiva();
  if (termo.trim().length < 2) return [];
  const supabase = await clienteServidor();
  const { data } = await supabase.rpc("buscar_clientes", { termo }).range(0, 14);
  return (data ?? []).map((c) => ({ id: c.id, razao_social: c.razao_social, documento: c.documento, cidade: c.cidade, uf: c.uf, contato: c.contato }));
}

/** Novo orçamento: com cliente escolhido, cliente novo (cadastro rápido) ou sem cliente ainda. */
export async function criarOrcamento(_: { erro?: string }, form: FormData): Promise<{ erro?: string }> {
  await exigirVendas();
  const supabase = await clienteServidor();
  let clienteId: number | null = Number(form.get("cliente_id")) || null;

  const razao = so(form.get("razao_social"));
  if (!clienteId && razao) {
    const doc = so(form.get("documento")).replace(/\D/g, "");
    if (doc && !(doc.length === 14 ? validarCnpj(doc) : doc.length === 11)) return { erro: "CNPJ/CPF inválido. Confira os números." };
    const uf = so(form.get("uf")).toUpperCase();
    if (uf && !/^[A-Z]{2}$/.test(uf)) return { erro: "UF com 2 letras (ex.: MT)." };
    const { data, error } = await supabase
      .from("clientes")
      .insert({ razao_social: razao.toUpperCase(), documento: doc || null, cidade: so(form.get("cidade")).toUpperCase() || null, uf: uf || null })
      .select("id")
      .single();
    if (error) return { erro: /duplicate|unique/.test(error.message) ? "Já existe cliente com esse CNPJ/CPF. Busque pelo número." : "Não foi possível cadastrar o cliente." };
    clienteId = data.id;
  }

  const { data: id, error } = await supabase.rpc("criar_orcamento", { cliente: clienteId ?? undefined });
  if (error || !id) return { erro: "Não foi possível criar o orçamento." };
  redirect(`/orcamentos/${id}`);
}

/* ------------------------------------------------ Cabeçalho ------------------------------------------------ */

const CAMPOS_TEXTO = [
  "cliente_nome",
  "cliente_documento",
  "cliente_ie",
  "entrega_local",
  "entrega_endereco",
  "entrega_cidade",
  "entrega_uf",
  "contato",
  "telefone",
  "celular",
  "email",
  "prazo_entrega",
  "condicao_pagamento",
  "frete",
  "observacoes",
] as const;

export async function salvarCabecalho(_: { erro?: string; ok?: string }, form: FormData): Promise<{ erro?: string; ok?: string }> {
  await exigirVendas();
  const id = Number(form.get("id"));
  const supabase = await clienteServidor();
  const texto: Record<(typeof CAMPOS_TEXTO)[number], string | null> = Object.fromEntries(
    CAMPOS_TEXTO.map((c) => [c, so(form.get(c)) || null]),
  ) as Record<(typeof CAMPOS_TEXTO)[number], string | null>;
  texto.cliente_documento = texto.cliente_documento?.replace(/\D/g, "") || null;
  texto.entrega_uf = texto.entrega_uf?.toUpperCase() || null;
  if (texto.entrega_uf && !/^[A-Z]{2}$/.test(texto.entrega_uf)) return { erro: "UF com 2 letras (ex.: MT)." };
  // Campos obrigatórios (prazo, pagamento, frete) são conferidos logo abaixo antes de gravar.
  const dados: Record<string, unknown> = { ...texto };
  for (const c of ["prazo_entrega", "condicao_pagamento", "frete"] as const) {
    if (!dados[c]) return { erro: "Prazo de entrega, condição de pagamento e frete não podem ficar vazios." };
  }
  const validade = Number(form.get("validade_dias"));
  if (!(validade > 0)) return { erro: "Validade em dias (ex.: 5)." };
  dados.validade_dias = validade;
  const modalidade = so(form.get("modalidade_custo"));
  if (modalidade === "CIF" || modalidade === "FOB") dados.modalidade_custo = modalidade;

  const { data: orc, error } = await supabase.from("orcamentos").update(dados as unknown as AtualizaOrcamento).eq("id", id).eq("atual", true).select("cliente_id").maybeSingle();
  if (error || !orc) return { erro: "Não foi possível salvar (é a versão atual?)." };

  // Completa no cadastro do cliente só o que estava faltando.
  if (orc.cliente_id) {
    const { data: c } = await supabase.from("clientes").select("*").eq("id", orc.cliente_id).maybeSingle();
    if (c) {
      const completar: Record<string, string> = {};
      const mapa: Array<[keyof typeof c, string]> = [
        ["documento", "cliente_documento"],
        ["ie", "cliente_ie"],
        ["endereco", "entrega_endereco"],
        ["cidade", "entrega_cidade"],
        ["uf", "entrega_uf"],
        ["contato", "contato"],
        ["telefone", "telefone"],
        ["celular", "celular"],
        ["email", "email"],
      ];
      for (const [campoCliente, campoOrc] of mapa) if (!c[campoCliente] && dados[campoOrc]) completar[campoCliente] = dados[campoOrc] as string;
      if (Object.keys(completar).length) await supabase.from("clientes").update(completar as AtualizaCliente).eq("id", c.id);
    }
  }
  revalidatePath(`/orcamentos/${id}`);
  return { ok: "Salvo." };
}

/* ------------------------------------------------ Itens ------------------------------------------------ */

export interface OpcaoItem {
  origem: "TABELA" | "ESTOQUE";
  chave: string;
  marca: string;
  codigo: string;
  descricao: string;
  unidade: string;
  ipi: number;
  custoAgua: number | null;
  custoEsgoto: number | null;
  detalhe: string;
}

/** Busca itens para orçar: tabelas vigentes (PAM na modalidade do orçamento + Angolini) e produtos do estoque com custo. */
export async function buscarItensOrcamento(termo: string, modalidade: "CIF" | "FOB"): Promise<OpcaoItem[]> {
  await exigirVendas();
  if (termo.trim().length < 2) return [];
  const supabase = await clienteServidor();
  const [{ data: tab }, { data: est }] = await Promise.all([
    supabase.rpc("buscar_precos", { termo }).range(0, 59),
    supabase.rpc("buscar_estoque", { termo }).not("valor_unitario", "is", null).range(0, 7),
  ]);
  const daTabela = (tab ?? [])
    .filter((p) => p.marca !== "PAM" || p.modalidade === modalidade)
    .slice(0, 20)
    .map<OpcaoItem>((p) => ({
      origem: "TABELA",
      chave: `T:${p.marca}:${p.modalidade}:${p.codigo}`,
      marca: p.marca!,
      codigo: p.codigo!,
      descricao: p.descricao!,
      unidade: p.unidade === "M" ? "M" : "UN",
      ipi: Number(p.ipi),
      custoAgua: Number(p.preco_com_ipi),
      custoEsgoto: p.preco_com_ipi_esgoto === null ? null : Number(p.preco_com_ipi_esgoto),
      detalhe: `${p.marca} ${p.modalidade} · cód. ${p.codigo}`,
    }));
  const doEstoque = (est ?? []).map<OpcaoItem>((p) => ({
    origem: "ESTOQUE",
    chave: `E:${p.id}`,
    marca: "ESTOQUE",
    codigo: p.codigo!,
    descricao: p.descricao!,
    unidade: p.unidade!,
    ipi: 0.0325,
    custoAgua: Number(p.valor_unitario),
    custoEsgoto: null,
    detalhe: `Estoque · ${p.codigo} · saldo ${Number(p.saldo).toLocaleString("pt-BR")}`,
  }));
  return [...daTabela, ...doEstoque];
}

interface NovoItem {
  orcamentoId: number;
  chave?: string;
  aplicacao: "ÁGUA" | "ESGOTO";
  quantidade: string;
  /** Item avulso (fora das tabelas): descrição, unidade, custo com IPI e IPI digitados. */
  avulso?: { descricao: string; unidade: string; custo: string; ipi: string };
}

/** Custo com IPI vigente de um item de tabela (água/esgoto) — sempre lido do banco, nunca do navegador. */
async function custoTabela(supabase: Awaited<ReturnType<typeof clienteServidor>>, marca: string, modalidade: string, codigo: string, aplicacao: string) {
  const { data } = await supabase.from("precos_vigentes").select("*").eq("marca", marca).eq("modalidade", modalidade as "CIF" | "FOB").eq("codigo", codigo).maybeSingle();
  if (!data) return null;
  const esgoto = aplicacao === "ESGOTO" && data.preco_com_ipi_esgoto !== null;
  return { custo: Number(esgoto ? data.preco_com_ipi_esgoto : data.preco_com_ipi), ipi: Number(data.ipi), descricao: data.descricao!, unidade: data.unidade === "M" ? "M" : "UN" };
}

export async function adicionarItem(n: NovoItem): Promise<{ erro?: string; aviso?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const supabase = await clienteServidor();
  const { data: orc } = await supabase.from("orcamentos").select("id, multiplicador, modalidade_custo, atual, status").eq("id", n.orcamentoId).maybeSingle();
  if (!orc || !orc.atual || !["RASCUNHO", "ENVIADO"].includes(orc.status)) return { erro: "Este orçamento não pode mais ser alterado." };

  let item: { origem: string; marca: string | null; codigo: string | null; produto_id: string | null; descricao: string; unidade: string; custo: number; ipi: number };
  let aviso: string | undefined;

  if (n.avulso) {
    const custo = lerQuantidade(n.avulso.custo);
    const ipi = lerQuantidade(n.avulso.ipi || "3,25");
    if (!n.avulso.descricao.trim()) return { erro: "Descreva o item." };
    if (custo === null || custo <= 0) return { erro: "Informe o custo com IPI (ex.: 120,50)." };
    if (ipi === null || ipi < 0 || ipi > 30) return { erro: "IPI em % (ex.: 3,25)." };
    item = { origem: "AVULSO", marca: null, codigo: null, produto_id: null, descricao: n.avulso.descricao.trim(), unidade: n.avulso.unidade, custo, ipi: ipi / 100 };
  } else if (n.chave?.startsWith("T:")) {
    const [, marca, modalidade, ...resto] = n.chave.split(":");
    let codigo = resto.join(":");
    let c = await custoTabela(supabase, marca!, modalidade!, codigo, n.aplicacao);
    if (!c) return { erro: "Item não está mais na tabela vigente." };
    // Regra: tubo ponta-bolsa DN100 pedido como K7 → cotar K9 (descrição e custo do K9).
    const k9 = aplicarRegraK7paraK9(c.descricao);
    if (k9.alterado) {
      const { data: alt } = await supabase.from("precos_vigentes").select("codigo").eq("marca", marca!).eq("modalidade", modalidade as "CIF" | "FOB").eq("descricao", k9.descricao).maybeSingle();
      if (alt?.codigo) {
        codigo = alt.codigo;
        c = (await custoTabela(supabase, marca!, modalidade!, codigo, n.aplicacao))!;
        aviso = `Tubo DN100 K7 cotado como K9 (${c.descricao}).`;
      }
    }
    item = { origem: "TABELA", marca: marca!, codigo, produto_id: null, descricao: c.descricao, unidade: c.unidade, custo: c.custo, ipi: c.ipi };
  } else if (n.chave?.startsWith("E:")) {
    const { data: p } = await supabase.from("estoque_valorizado").select("id, codigo, descricao, unidade, valor_unitario").eq("id", n.chave.slice(2)).maybeSingle();
    if (!p?.valor_unitario) return { erro: "Produto sem custo cadastrado." };
    item = { origem: "ESTOQUE", marca: null, codigo: p.codigo, produto_id: p.id, descricao: p.descricao!, unidade: p.unidade!, custo: Number(p.valor_unitario), ipi: 0.0325 };
  } else {
    return { erro: "Escolha um item." };
  }

  const qtd = lerQuantidade(n.quantidade);
  if (qtd === null || qtd <= 0) return { erro: "Quantidade inválida." };
  if (item.unidade === "UN" && !Number.isInteger(qtd)) return { erro: "Item em UN não aceita quantidade fracionada." };

  const mult = Number(orc.multiplicador);
  const preco = calcularPrecoItem({ custoComIpi: item.custo, multiplicador: mult, aliquotaIpi: item.ipi });
  const { data: ult } = await supabase.from("orcamento_itens").select("ordem").eq("orcamento_id", orc.id).order("ordem", { ascending: false }).limit(1).maybeSingle();
  const { error } = await supabase.from("orcamento_itens").insert({
    orcamento_id: orc.id,
    ordem: (ult?.ordem ?? 0) + 1,
    origem: item.origem,
    marca: item.marca,
    codigo_fornecedor: item.codigo,
    produto_id: item.produto_id,
    descricao: item.descricao,
    aplicacao: n.aplicacao,
    unidade: item.unidade,
    quantidade: qtd,
    custo_com_ipi: item.custo,
    aliquota_ipi: item.ipi,
    multiplicador: mult,
    preco_com_ipi: preco.precoComIpi,
    prazo_entrega_dias: null,
  });
  if (error) return { erro: "Não foi possível adicionar o item." };
  revalidatePath(`/orcamentos/${orc.id}`);
  return { aviso };
}

export async function atualizarItem(d: {
  itemId: number;
  quantidade: string;
  multiplicador: string;
  aplicacao: "ÁGUA" | "ESGOTO";
  prazo: string;
  descricao: string;
}): Promise<{ erro?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const supabase = await clienteServidor();
  const { data: it } = await supabase.from("orcamento_itens").select("*, orcamentos(modalidade_custo)").eq("id", d.itemId).maybeSingle();
  if (!it) return { erro: "Item não encontrado." };
  const qtd = lerQuantidade(d.quantidade);
  const mult = lerQuantidade(d.multiplicador);
  if (qtd === null || qtd <= 0) return { erro: "Quantidade inválida." };
  if (it.unidade === "UN" && !Number.isInteger(qtd)) return { erro: "Item em UN não aceita fração." };
  if (mult === null || mult <= 0 || mult > 10) return { erro: "Multiplicador inválido (ex.: 1,6 ou 1,45)." };
  const prazo = d.prazo.trim() === "" ? null : Number(d.prazo);
  if (prazo !== null && !(Number.isInteger(prazo) && prazo >= 0)) return { erro: "Prazo de entrega em dias (número inteiro)." };
  if (!d.descricao.trim()) return { erro: "A descrição não pode ficar vazia." };

  // Mudou a aplicação de um item Angolini? O custo muda (água × esgoto).
  let custo = Number(it.custo_com_ipi);
  if (it.origem === "TABELA" && it.marca && it.codigo_fornecedor && d.aplicacao !== it.aplicacao) {
    const c = await custoTabela(supabase, it.marca, it.marca === "PAM" ? (it.orcamentos?.modalidade_custo ?? "CIF") : "FOB", it.codigo_fornecedor, d.aplicacao);
    if (c) custo = c.custo;
  }
  const preco = calcularPrecoItem({ custoComIpi: custo, multiplicador: mult, aliquotaIpi: Number(it.aliquota_ipi) });
  const { error, data } = await supabase
    .from("orcamento_itens")
    .update({
      quantidade: qtd,
      multiplicador: mult,
      aplicacao: d.aplicacao,
      prazo_entrega_dias: prazo,
      descricao: d.descricao.trim(),
      custo_com_ipi: custo,
      preco_com_ipi: preco.precoComIpi,
    })
    .eq("id", d.itemId)
    .select("orcamento_id");
  if (error || !data?.length) return { erro: "Não foi possível salvar (o orçamento ainda pode ser alterado?)." };
  revalidatePath(`/orcamentos/${it.orcamento_id}`);
  return {};
}

export async function removerItem(itemId: number): Promise<{ erro?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const supabase = await clienteServidor();
  const { data } = await supabase.from("orcamento_itens").delete().eq("id", itemId).select("orcamento_id");
  if (!data?.length) return { erro: "Não foi possível remover." };
  // Renumera a ordem dos itens que ficaram.
  const orcId = data[0]!.orcamento_id;
  const { data: rest } = await supabase.from("orcamento_itens").select("id, ordem").eq("orcamento_id", orcId).order("ordem");
  for (const [i, r] of (rest ?? []).entries()) if (r.ordem !== i + 1) await supabase.from("orcamento_itens").update({ ordem: i + 1 }).eq("id", r.id);
  revalidatePath(`/orcamentos/${orcId}`);
  return {};
}

/** Prazo de entrega igual para todos os itens (o mais comum). */
export async function prazoParaTodos(orcamentoId: number, prazo: string): Promise<{ erro?: string }> {
  await exigirVendas();
  const dias = Number(prazo);
  if (!(Number.isInteger(dias) && dias >= 0)) return { erro: "Prazo em dias (número inteiro)." };
  const supabase = await clienteServidor();
  const { error } = await supabase.from("orcamento_itens").update({ prazo_entrega_dias: dias }).eq("orcamento_id", orcamentoId);
  if (error) return { erro: "Não foi possível salvar." };
  revalidatePath(`/orcamentos/${orcamentoId}`);
  return {};
}

/* ------------------------------------------------ Status e versões ------------------------------------------------ */

export async function mudarStatus(orcamentoId: number, status: "ENVIADO" | "APROVADO" | "PERDIDO" | "CANCELADO" | "RASCUNHO"): Promise<{ erro?: string }> {
  await exigirVendas();
  const supabase = await clienteServidor();
  const { data, error } = await supabase.from("orcamentos").update({ status }).eq("id", orcamentoId).eq("atual", true).select("id");
  if (error || !data?.length) return { erro: "Não foi possível mudar a situação." };
  revalidatePath(`/orcamentos/${orcamentoId}`);
  revalidatePath("/orcamentos");
  return {};
}

export async function novaVersao(orcamentoId: number): Promise<{ erro?: string }> {
  await exigirVendas();
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("nova_versao_orcamento", { orc: orcamentoId });
  if (error || !data) return { erro: "Não foi possível criar a nova versão." };
  redirect(`/orcamentos/${data}`);
}
