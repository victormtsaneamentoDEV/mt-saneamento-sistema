"use server";

import { enviarPushesPendentes } from "@/lib/push";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  contribuintePelaIe,
  aplicarRegraK7paraK9,
  calcularPrecoItem,
  custoTuboConfigurado,
  descricaoTuboFabricado,
  DNS_FABRICADO,
  flangeAvulsoPam,
  qtdFlanges,
  tuboBasePam,
  validarCnpj,
  validarComprimento,
  type Extremidades,
  type PN,
  DESCONTO_MAXIMO,
  MULTIPLICADOR_FABRICADO,
  formatarMultiplicador,
  custoTuboAngoliniComIpi,
  IPI_TUBO_ANGOLINI,
  descricaoTuboAngolini,
  DNS_ANGOLINI,
  MULTIPLICADOR_TUBO_ANGOLINI,
  TUBOS_ANGOLINI_PADRAO,
  type CustoAngoliniDn,
  normalizarMultiplicador,
  resolverMultiplicador,
  ajustarParaTotal,
  bolsasDoItem,
  ehJuntaPam,
  type TipoJunta,
  multiplicadorParaPreco,
  totalAtual,
  type ItemAjuste,
  marcaDoCusto,
  acrescimoPnAngolini,
  type PnAngolini,
} from "@mt-saneamento/regras";
import { lerLinhasXlsx } from "@mt-saneamento/importacao/ler-linhas";
import { lerCsv, lerListaItens } from "@mt-saneamento/importacao/lista-itens";
import { custoItemTabela } from "@/lib/custo-tabela";
import { CODIGO_XP_SP } from "@/lib/itens-ocultos";
import { lerQuantidade } from "@/lib/quantidade";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { Database } from "@/lib/supabase/tipos-banco";
import { plural } from "@/lib/plural";

type AtualizaOrcamento = Database["public"]["Tables"]["orcamentos"]["Update"];
type AtualizaCliente = Database["public"]["Tables"]["clientes"]["Update"];

const VENDE = new Set(["admin", "gerente", "vendas"]);

async function exigirVendas() {
  const s = await exigirSessaoAtiva();
  if (!VENDE.has(s.papel))
    throw new Error("Só Vendas, Gerente e Admin mexem em orçamentos.");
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
  contribuinte_icms: boolean | null;
}

export async function buscarClientes(termo: string): Promise<ClienteBusca[]> {
  await exigirSessaoAtiva();
  if (termo.trim().length < 2) return [];
  const supabase = await clienteServidor();
  const { data } = await supabase
    .rpc("buscar_clientes", { termo })
    .range(0, 14);
  return (data ?? []).map((c) => ({
    id: c.id,
    razao_social: c.razao_social,
    documento: c.documento,
    cidade: c.cidade,
    uf: c.uf,
    contato: c.contato,
    contribuinte_icms: c.contribuinte_icms,
  }));
}

/** Novo orçamento: com cliente escolhido, cliente novo (cadastro rápido) ou sem cliente ainda. */
export async function criarOrcamento(
  _: { erro?: string },
  form: FormData,
): Promise<{ erro?: string }> {
  await exigirVendas();
  const supabase = await clienteServidor();
  let clienteId: number | null = Number(form.get("cliente_id")) || null;

  const razao = so(form.get("razao_social"));
  if (!clienteId && razao) {
    const doc = so(form.get("documento")).replace(/\D/g, "");
    if (doc && !(doc.length === 14 ? validarCnpj(doc) : doc.length === 11))
      return { erro: "CNPJ/CPF inválido. Confira os números." };
    const uf = so(form.get("uf")).toUpperCase();
    if (uf && !/^[A-Z]{2}$/.test(uf))
      return { erro: "UF com 2 letras (ex.: MT)." };
    const { data, error } = await supabase
      .from("clientes")
      .insert({
        razao_social: razao.toUpperCase(),
        documento: doc || null,
        cidade: so(form.get("cidade")).toUpperCase() || null,
        uf: uf || null,
        contribuinte_icms: so(form.get("contribuinte_icms")) === "sim" ? true : so(form.get("contribuinte_icms")) === "nao" ? false : null,
      })
      .select("id")
      .single();
    if (error)
      return {
        erro: /duplicate|unique/.test(error.message)
          ? "Já existe cliente com esse CNPJ/CPF. Busque pelo número."
          : "O cliente não foi cadastrado. Tente de novo.",
      };
    clienteId = data.id;
  }

  const { data: id, error } = await supabase.rpc("criar_orcamento", {
    cliente: clienteId ?? undefined,
  });
  if (error || !id) return { erro: "O orçamento não foi criado. Tente de novo." };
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
  "obra",
  "contato",
  "telefone",
  "celular",
  "email",
  "prazo_entrega",
  "condicao_pagamento",
  "frete",
  "observacoes",
  "numero_proposta",
] as const;

export async function salvarCabecalho(
  _: { erro?: string; ok?: string },
  form: FormData,
): Promise<{ erro?: string; ok?: string }> {
  await exigirVendas();
  const id = Number(form.get("id"));
  const supabase = await clienteServidor();
  const texto: Record<(typeof CAMPOS_TEXTO)[number], string | null> =
    Object.fromEntries(
      CAMPOS_TEXTO.map((c) => [c, so(form.get(c)) || null]),
    ) as Record<(typeof CAMPOS_TEXTO)[number], string | null>;
  // Tudo em MAIÚSCULAS (pedido do Victor, 12/11/2026), menos o e-mail.
  for (const c of CAMPOS_TEXTO)
    if (c !== "email" && texto[c]) texto[c] = texto[c]!.toLocaleUpperCase("pt-BR");
  texto.cliente_documento = texto.cliente_documento?.replace(/\D/g, "") || null;
  texto.entrega_uf = texto.entrega_uf?.toUpperCase() || null;
  if (texto.entrega_uf && !/^[A-Z]{2}$/.test(texto.entrega_uf))
    return { erro: "UF com 2 letras (ex.: MT)." };
  // Campos obrigatórios (prazo, pagamento, frete) são conferidos logo abaixo antes de gravar.
  const dados: Record<string, unknown> = { ...texto };
  for (const c of ["prazo_entrega", "condicao_pagamento", "frete"] as const) {
    if (!dados[c])
      return {
        erro: "Prazo de entrega, condição de pagamento e frete não podem ficar vazios.",
      };
  }
  const validade = Number(form.get("validade_dias"));
  if (!(validade > 0)) return { erro: "Validade em dias (ex.: 5)." };
  dados.validade_dias = validade;
  const representante = Number(so(form.get("representante_id")));
  dados.representante_id = representante > 0 ? representante : null;
  const finalidade = so(form.get("finalidade"));
  if (finalidade === "CONSUMO" || finalidade === "REVENDA") dados.finalidade = finalidade;
  const modalidade = so(form.get("modalidade_custo"));
  if (modalidade === "CIF" || modalidade === "FOB")
    dados.modalidade_custo = modalidade;
  // DIFAL: o banco recalcula os preços dos itens quando isto ou a UF mudam.
  // Em branco = automático pela IE (Victor, 30/11/2026: sem IE = não contribuinte; órgão público = não).
  const contribuinte = so(form.get("cliente_contribuinte"));
  const ieForm = so(form.get("cliente_ie"));
  const nomeForm = so(form.get("cliente_nome"));
  dados.cliente_contribuinte =
    contribuinte === "sim" ? true : contribuinte === "nao" ? false : nomeForm || ieForm ? contribuintePelaIe(ieForm, nomeForm) : null;
  dados.encargos_no_preco = form.get("encargos_no_preco") === "on";
  const comissao = Number(so(form.get("comissao")));
  // Comissão de 0% a 5% (Victor, 09/12/2026; antes até 3%).
  if ([0, 1, 2, 3, 4, 5].includes(comissao)) dados.comissao = comissao / 100;
  // Margem sobre o custo (Victor, 09/12/2026: "coloca a margem para ser alterada, mas deixe no padrão 60%").
  // Número = preço = custo × (1 + %); vazio = pela conta (lucro 10%). Sem mexer no campo, nada muda.
  const margemTexto = so(form.get("margem_custo")).replace("%", "").replace(",", ".").trim();
  const margemInicial = so(form.get("margem_inicial")).replace(",", ".");
  if (margemTexto !== (margemInicial === "grupo" ? "" : margemInicial)) {
    if (margemTexto === "") {
      dados.margem_por_grupo = false;
      dados.margem_custo = null;
    } else {
      const m = Number(margemTexto);
      if (!Number.isFinite(m) || m < 0 || m > 500)
        return { erro: "Margem: informe a % de 0 a 500 (ex.: 60), ou deixe vazio para a conta com lucro de 10%." };
      dados.margem_por_grupo = true;
      dados.margem_custo = Math.round((1 + m / 100) * 10000) / 10000;
    }
  }
  // Frete e despesas só deste orçamento: vazio = padrão da configuração; 0 = remove (Victor, 25/11/2026).
  for (const campo of ["frete_pct", "despesas_pct"] as const) {
    const t = so(form.get(campo)).replace("%", "").replace(",", ".").trim();
    if (t === "") dados[campo] = null;
    else {
      const n = Number(t);
      if (!Number.isFinite(n) || n < 0 || n >= 50)
        return { erro: `${campo === "frete_pct" ? "Frete" : "Despesas"}: informe a % de 0 a 49 (ex.: 8 ou 7,5), ou deixe vazio para o padrão.` };
      dados[campo] = Math.round(n * 100) / 10000;
    }
  }

  // Impostos tirados só desta proposta (Victor, 27/11/2026).
  dados.impostos_removidos = ["PIS", "COFINS", "ICMS", "IRPJ_CSLL"].filter((k) => form.get(`tirar_${k}`) === "on");
  const { data: orc, error } = await supabase
    .from("orcamentos")
    .update(dados as unknown as AtualizaOrcamento)
    .eq("id", id)
    .eq("atual", true)
    .select("cliente_id")
    .maybeSingle();
  if (error || !orc)
    return { erro: "Não deu para salvar. Confira se você está na versão atual do orçamento." };

  // Completa no cadastro do cliente só o que estava faltando.
  if (orc.cliente_id) {
    const { data: c } = await supabase
      .from("clientes")
      .select("*")
      .eq("id", orc.cliente_id)
      .maybeSingle();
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
      for (const [campoCliente, campoOrc] of mapa)
        if (!c[campoCliente] && dados[campoOrc])
          completar[campoCliente] = dados[campoOrc] as string;
      // Contribuinte de ICMS: o que foi informado no orçamento vale para o cadastro.
      const atualizar: Record<string, unknown> = { ...completar };
      if (dados.cliente_contribuinte !== null && dados.cliente_contribuinte !== undefined && c.contribuinte_icms !== dados.cliente_contribuinte)
        atualizar.contribuinte_icms = dados.cliente_contribuinte;
      if (Object.keys(atualizar).length)
        await supabase
          .from("clientes")
          .update(atualizar as AtualizaCliente)
          .eq("id", c.id);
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

/** Par pintado (PAM) de cada código SP do estoque: custo com IPI e IPI da peça pintada. */
async function pintadasPam(
  supabase: Awaited<ReturnType<typeof clienteServidor>>,
  codigos: string[],
  modalidade: string,
): Promise<Map<string, { custo: number; ipi: number; descricao: string }>> {
  if (!codigos.length) return new Map();
  const { data } = await supabase.rpc("pam_pintadas", { codigos, modalidade });
  return new Map(
    (data ?? []).map((r) => [r.codigo_sp, { custo: Number(r.preco_com_ipi), ipi: Number(r.ipi ?? 0.0325), descricao: r.descricao }]),
  );
}

/** Busca itens para orçar: tabelas vigentes (PAM na modalidade do orçamento + Angolini + Fanuel) e produtos do estoque com custo. */
export async function buscarItensOrcamento(
  termo: string,
  modalidade: "CIF" | "FOB",
): Promise<OpcaoItem[]> {
  await exigirVendas();
  if (termo.trim().length < 2) return [];
  const supabase = await clienteServidor();
  const [{ data: tab }, { data: est }] = await Promise.all([
    supabase
      .rpc("buscar_precos", { termo })
      .not("descricao", "imatch", CODIGO_XP_SP)
      .range(0, 59),
    supabase
      .rpc("buscar_estoque", { termo })
      .not("valor_unitario", "is", null)
      .range(0, 7),
  ]);
  const daTabela = (tab ?? [])
    .filter((p) => p.marca !== "PAM" || p.modalidade === modalidade)
    // Tubo flangeado/cilíndrico é sempre fabricado: custo pela calculadora "Tubo fabricado" (até DN 700) ou
    // Angolini (maiores), nunca o pronto da tabela PAM (Victor, 14/12/2026).
    .filter((p) => !(p.marca === "PAM" && /^TUBO-(FL|FP|FB|CILIND)\b/i.test(p.descricao ?? "")))
    // Conexões: custo da PAM até DN 300 e da Angolini acima (Victor, 02/12 e 07/12/2026).
    .filter((p) => {
      const so = marcaDoCusto(p.descricao ?? "");
      return so === null || p.marca === so;
    })
    .slice(0, 20)
    .map<OpcaoItem>((p) => ({
      origem: "TABELA",
      chave: `T:${p.marca}:${p.modalidade}:${p.codigo}`,
      marca: p.marca!,
      codigo: p.codigo!,
      descricao: p.descricao!,
      unidade: p.unidade === "M" ? "M" : "UN",
      // Angolini: coluna C/IPI de água/esgoto com o IPI da tabela; Fanuel: sem IPI e IPI 0 (veja lib/custo-tabela.ts).
      ipi: custoItemTabela(p, "ÁGUA").ipi,
      custoAgua: custoItemTabela(p, "ÁGUA").custo,
      custoEsgoto:
        p.preco_com_ipi_esgoto === null ? null : custoItemTabela(p, "ESGOTO").custo,
      detalhe: `${p.marca} ${p.modalidade} · cód. ${p.codigo}`,
    }));
  // Estoque comprado SP (sem pintura): orça pelo custo da mesma peça PINTADA da PAM (Victor, 02/12/2026).
  // Conexão acima de DN 300 fica com o custo Angolini do cadastro, sem trocar pela pintada da PAM (Victor, 07/12/2026).
  const pintadas = await pintadasPam(
    supabase,
    (est ?? []).filter((p) => marcaDoCusto(p.descricao ?? "") !== "ANGOLINI").map((p) => p.codigo!),
    modalidade,
  );
  const doEstoque = (est ?? []).map<OpcaoItem>((p) => {
    const pint = pintadas.get(p.codigo!);
    return {
      origem: "ESTOQUE",
      chave: `E:${p.id}`,
      marca: "ESTOQUE",
      codigo: p.codigo!,
      descricao: p.descricao!,
      unidade: p.unidade!,
      ipi: pint ? pint.ipi : 0.0325,
      custoAgua: pint ? pint.custo : Number(p.valor_unitario),
      custoEsgoto: null,
      detalhe:
        `Estoque · ${p.codigo} · saldo ${Number(p.saldo).toLocaleString("pt-BR")}` +
        (pint ? ` · custo da peça pintada (${pint.descricao})` : ""),
    };
  });
  // Ordem alfanumérica (pedido do Victor): números em ordem natural (DN 80 antes de DN 100).
  return [...daTabela, ...doEstoque].sort((a, b) =>
    a.descricao.localeCompare(b.descricao, "pt-BR", { numeric: true, sensitivity: "base" }),
  );
}

interface NovoItem {
  orcamentoId: number;
  chave?: string;
  aplicacao: "ÁGUA" | "ESGOTO";
  quantidade: string;
  /** Item avulso (fora das tabelas): descrição, unidade, custo com IPI e IPI digitados. */
  avulso?: { descricao: string; unidade: string; custo: string; ipi: string };
  /** Juntas travadas marcadas no "Adicionar item" (item com bolsa JGS). */
  juntas?: TipoJunta[];
  /** PN da peça Angolini (a tabela é PN 10; 16/25 somam o acréscimo de packages/regras/pn-angolini.ts). */
  pn?: PnAngolini;
}

/** Custo com IPI vigente de um item de tabela (água/esgoto) — sempre lido do banco, nunca do navegador. */
async function custoTabela(
  supabase: Awaited<ReturnType<typeof clienteServidor>>,
  marca: string,
  modalidade: string,
  codigo: string,
  aplicacao: string,
) {
  const { data } = await supabase
    .from("precos_vigentes")
    .select("*")
    .eq("marca", marca)
    .eq("modalidade", modalidade as "CIF" | "FOB")
    .eq("codigo", codigo)
    .maybeSingle();
  if (!data) return null;
  const { custo, ipi } = custoItemTabela(data, aplicacao);
  return {
    custo,
    ipi,
    descricao: data.descricao!,
    unidade: data.unidade === "M" ? "M" : "UN",
  };
}

export async function adicionarItem(
  n: NovoItem,
): Promise<{ erro?: string; aviso?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const supabase = await clienteServidor();
  const { data: orc } = await supabase
    .from("orcamentos")
    .select("id, multiplicador, modalidade_custo, atual, status")
    .eq("id", n.orcamentoId)
    .maybeSingle();
  if (!orc || !orc.atual || !["RASCUNHO", "ENVIADO"].includes(orc.status))
    return { erro: "Este orçamento não pode mais ser alterado." };

  let item: {
    origem: string;
    marca: string | null;
    codigo: string | null;
    produto_id: string | null;
    descricao: string;
    unidade: string;
    custo: number;
    ipi: number;
    multProduto?: number;
  };
  let aviso: string | undefined;

  if (n.avulso) {
    const custo = lerQuantidade(n.avulso.custo);
    const ipi = lerQuantidade(n.avulso.ipi || "3,25");
    if (!n.avulso.descricao.trim()) return { erro: "Descreva o item." };
    // Custo em branco = item sem valor; o custo é informado depois, ao abrir o item (Victor, 09/12/2026).
    if (custo === null && n.avulso.custo.trim()) return { erro: "Custo com IPI inválido (ex.: 120,50)." };
    if (custo !== null && custo < 0) return { erro: "Custo com IPI inválido (ex.: 120,50)." };
    if (ipi === null || ipi < 0 || ipi > 30)
      return { erro: "IPI em % (ex.: 3,25)." };
    item = {
      origem: "AVULSO",
      marca: null,
      codigo: null,
      produto_id: null,
      descricao: n.avulso.descricao.trim().toLocaleUpperCase("pt-BR"),
      unidade: n.avulso.unidade,
      custo: custo ?? 0,
      ipi: ipi / 100,
    };
  } else if (n.chave?.startsWith("T:")) {
    const [, marca, modalidade, ...resto] = n.chave.split(":");
    let codigo = resto.join(":");
    let c = await custoTabela(
      supabase,
      marca!,
      modalidade!,
      codigo,
      n.aplicacao,
    );
    if (!c) return { erro: "Item não está mais na tabela vigente." };
    // Regra: tubo ponta-bolsa DN100 pedido como K7 → cotar K9 (descrição e custo do K9).
    const k9 = aplicarRegraK7paraK9(c.descricao);
    if (k9.alterado) {
      const { data: alt } = await supabase
        .from("precos_vigentes")
        .select("codigo")
        .eq("marca", marca!)
        .eq("modalidade", modalidade as "CIF" | "FOB")
        .eq("descricao", k9.descricao)
        .maybeSingle();
      if (alt?.codigo) {
        codigo = alt.codigo;
        c = (await custoTabela(
          supabase,
          marca!,
          modalidade!,
          codigo,
          n.aplicacao,
        ))!;
        aviso = `Tubo DN100 K7 cotado como K9 (${c.descricao}).`;
      }
    }
    item = {
      origem: "TABELA",
      marca: marca!,
      codigo,
      produto_id: null,
      descricao: c.descricao,
      unidade: c.unidade,
      custo: c.custo,
      ipi: c.ipi,
    };
    // Peça Angolini em PN 16/25: acréscimo sobre o custo PN 10 pela quantidade de flanges (Victor, 10/12/2026).
    if (marca === "ANGOLINI" && n.pn && n.pn !== 10) {
      const r = acrescimoPnAngolini(c.descricao, n.pn);
      if ("erro" in r) return { erro: r.erro };
      item.custo = Math.round(c.custo * (1 + r.percentual / 100) * 1e4) / 1e4;
      item.descricao = r.descricao;
      aviso = `PN ${n.pn}: custo da Angolini PN 10 + ${r.percentual}%.`;
    }
  } else if (n.chave?.startsWith("E:")) {
    const [{ data: p }, { data: cad }] = await Promise.all([
      supabase
        .from("estoque_valorizado")
        .select("id, codigo, descricao, unidade, valor_unitario")
        .eq("id", n.chave.slice(2))
        .maybeSingle(),
      supabase
        .from("produtos")
        .select("multiplicador, aliquota_ipi")
        .eq("id", n.chave.slice(2))
        .maybeSingle(),
    ]);
    if (!p?.valor_unitario) return { erro: "Produto sem custo cadastrado." };
    const pint =
      marcaDoCusto(p.descricao ?? "") === "ANGOLINI"
        ? undefined
        : (await pintadasPam(supabase, [p.codigo!], orc.modalidade_custo)).get(p.codigo!);
    if (pint) aviso = `Custo da peça pintada da PAM (${pint.descricao}); o estoque é sem pintura (SP).`;
    item = {
      origem: "ESTOQUE",
      marca: null,
      codigo: p.codigo,
      produto_id: p.id,
      descricao: p.descricao!,
      unidade: p.unidade!,
      custo: pint ? pint.custo : Number(p.valor_unitario),
      ipi: pint ? pint.ipi : cad?.aliquota_ipi == null ? 0.0325 : Number(cad.aliquota_ipi),
      // Produto com multiplicador próprio (ex.: ANEL ABF = 2) usa o dele no lugar do multiplicador do orçamento.
      multProduto:
        cad?.multiplicador == null ? undefined : Number(cad.multiplicador),
    };
  } else {
    return { erro: "Escolha um item." };
  }

  const qtd = lerQuantidade(n.quantidade);
  if (qtd === null || qtd <= 0) return { erro: "Quantidade inválida." };
  if (item.unidade === "UN" && !Number.isInteger(qtd))
    return { erro: "Item em UN não aceita quantidade fracionada." };

  const mult = resolverMultiplicador({
    porProduto: item.multProduto,
    global: Number(orc.multiplicador),
  });
  const preco = calcularPrecoItem({
    custoComIpi: item.custo,
    multiplicador: mult,
    aliquotaIpi: item.ipi,
  });
  const { data: ult } = await supabase
    .from("orcamento_itens")
    .select("ordem")
    .eq("orcamento_id", orc.id)
    .order("ordem", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data: novo, error } = await supabase.from("orcamento_itens").insert({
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
    entrega: null,
  }).select("id").single();
  if (error || !novo) return { erro: "O item não entrou. Tente de novo." };
  // Juntas travadas marcadas junto (Victor, 26/11/2026: "coloca no adicionar item").
  const avisos = aviso ? [aviso] : [];
  for (const t of [...new Set(n.juntas ?? [])]) {
    const r = await alternarJunta(novo.id, t, true);
    if (r.erro) avisos.push(`Item entrou, mas sem a ${t}: ${r.erro}`);
    else if (r.ok) avisos.push(r.ok);
  }
  revalidatePath(`/orcamentos/${orc.id}`);
  return { aviso: avisos.length ? avisos.join(" ") : undefined };
}

export async function atualizarItem(d: {
  itemId: number;
  quantidade: string;
  multiplicador: string;
  /** Desconto em % ("0" a "5"). */
  desconto: string;
  aplicacao: "ÁGUA" | "ESGOTO";
  entrega: string;
  material: string;
  descricao: string;
  /** Custo c/ IPI digitado (item avulso, Victor, 09/12/2026); ausente = mantém. */
  custo?: string;
}): Promise<{ erro?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const supabase = await clienteServidor();
  const { data: it } = await supabase
    .from("orcamento_itens")
    .select("*, orcamentos(modalidade_custo)")
    .eq("id", d.itemId)
    .maybeSingle();
  if (!it) return { erro: "Item não encontrado." };
  const qtd = lerQuantidade(d.quantidade);
  const multDigitado = lerQuantidade(d.multiplicador);
  // Campo do multiplicador sem mudança (a tela mostra 4 casas): mantém o valor exato do item (ex.: 1,32822964),
  // para mexer só no desconto não alterar o preço base.
  // O campo é o multiplicador SOBRE O CUSTO (preço ≈ custo × número; Victor, 11/12/2026); o banco guarda × (1 − encargos).
  const fatorEnc = 1 - Number(it.encargos);
  const multIgual =
    d.multiplicador.trim() === formatarMultiplicador(Math.round((Number(it.multiplicador) / fatorEnc) * 1e8) / 1e8);
  const mult = multIgual
    ? Number(it.multiplicador)
    : multDigitado === null
      ? null
      : Math.round(normalizarMultiplicador(multDigitado) * fatorEnc * 1e10) / 1e10;
  if (qtd === null || qtd <= 0) return { erro: "Quantidade inválida." };
  if (it.unidade === "UN" && !Number.isInteger(qtd))
    return { erro: "Item em UN não aceita fração." };
  if (mult === null || mult <= 0 || mult > 10)
    return { erro: "Multiplicador inválido (ex.: 1,5 ou 1,45)." };
  const desconto = lerDesconto(d.desconto);
  if (desconto === null) return { erro: "Desconto de 0% a 5%." };
  const entrega = normalizarEntrega(d.entrega);
  if (entrega === false)
    return { erro: 'Entrega: número de dias (ex.: 15) ou "IMEDIATO".' };
  const material = d.material.trim().toUpperCase();
  if (!material || material.length > 10)
    return { erro: "Material (ex.: FFD, FF)." };
  if (!d.descricao.trim()) return { erro: "A descrição não pode ficar vazia." };

  // Mudou a aplicação de um item Angolini? O custo muda (água × esgoto).
  let custo = Number(it.custo_com_ipi);
  // Item avulso: o custo é digitado (pode ter entrado sem valor).
  if (d.custo !== undefined && it.origem === "AVULSO") {
    const c = lerValor(d.custo);
    if (c === null || c < 0) return { erro: "Custo c/ IPI inválido (ex.: 120,50)." };
    custo = Math.round(c * 10000) / 10000;
  }
  if (
    it.origem === "TABELA" &&
    it.marca &&
    it.codigo_fornecedor &&
    d.aplicacao !== it.aplicacao
  ) {
    const c = await custoTabela(
      supabase,
      it.marca,
      it.marca === "PAM" ? (it.orcamentos?.modalidade_custo ?? "CIF") : "FOB",
      it.codigo_fornecedor,
      d.aplicacao,
    );
    if (c) custo = c.custo;
  }
  const preco = calcularPrecoItem({
    custoComIpi: custo,
    multiplicador: mult,
    aliquotaIpi: Number(it.aliquota_ipi),
    desconto,
  });
  const { error, data } = await supabase
    .from("orcamento_itens")
    .update({
      quantidade: qtd,
      multiplicador: mult,
      // Multiplicador mudado à mão: a escolha nova vira a "de começo" deste item (o Voltar não desfaz).
      ...(multIgual ? {} : { multiplicador_antes_ajuste: null }),
      desconto,
      aplicacao: d.aplicacao,
      entrega,
      material,
      descricao: d.descricao.trim().toLocaleUpperCase("pt-BR"),
      custo_com_ipi: custo,
      preco_com_ipi: preco.precoComIpi,
    })
    .eq("id", d.itemId)
    .select("orcamento_id");
  if (error || !data?.length)
    return {
      erro: "Não deu para salvar. Este orçamento talvez não possa mais ser alterado.",
    };
  revalidatePath(`/orcamentos/${it.orcamento_id}`);
  return {};
}

/** "3" ou "3%" → 0,03; só 0% a 5% (inteiros, como na lista). */
function lerDesconto(v: string): number | null {
  const n = Number(String(v ?? "0").replace("%", "").replace(",", ".").trim() || "0");
  if (!Number.isInteger(n) || n < 0 || n > DESCONTO_MAXIMO * 100) return null;
  return n / 100;
}

/**
 * Multiplicador para TODOS os itens do orçamento de uma vez (ex.: × 1,35 num pedido grande).
 * Itens de produto com multiplicador próprio (anéis e parafusos × 2) mantêm o deles. O desconto de cada item fica como está.
 * O multiplicador do orçamento também muda (os próximos itens já entram com ele).
 */
export async function multiplicadorParaTodos(
  orcamentoId: number,
  multiplicador: string,
): Promise<{ erro?: string; ok?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const lido = lerQuantidade(multiplicador);
  const mult = lido === null ? null : normalizarMultiplicador(lido);
  if (mult === null || mult <= 0 || mult > 10)
    return { erro: "Multiplicador inválido (ex.: 1,5 ou 1,35)." };
  const supabase = await clienteServidor();
  const { data: itens } = await supabase
    .from("orcamento_itens")
    .select("id, produto_id, custo_com_ipi, aliquota_ipi, desconto, encargos")
    .eq("orcamento_id", orcamentoId);
  if (!itens) return { erro: "Orçamento não encontrado." };
  const ids = [...new Set(itens.map((i) => i.produto_id).filter((x): x is string => !!x))];
  const { data: proprios } = ids.length
    ? await supabase.from("produtos").select("id, multiplicador").in("id", ids).not("multiplicador", "is", null)
    : { data: [] as { id: string; multiplicador: number | null }[] };
  const multProduto = new Map((proprios ?? []).map((p) => [p.id, Number(p.multiplicador)]));
  const { error: e1 } = await supabase
    .from("orcamentos")
    .update({ multiplicador: mult })
    .eq("id", orcamentoId)
    .select("id")
    .single();
  if (e1) return { erro: "Não deu para alterar. Este orçamento talvez não possa mais ser alterado." };
  let mantidos = 0;
  for (const i of itens) {
    const proprio = i.produto_id ? multProduto.get(i.produto_id) : undefined;
    if (proprio !== undefined) mantidos++;
    // Número digitado = sobre o custo; o banco guarda × (1 − encargos) do item.
    const m = Math.round((proprio ?? mult) * (1 - Number(i.encargos)) * 1e10) / 1e10;
    const preco = calcularPrecoItem({
      custoComIpi: Number(i.custo_com_ipi),
      multiplicador: m,
      aliquotaIpi: Number(i.aliquota_ipi),
      desconto: Number(i.desconto),
    }).precoComIpi;
    const { error } = await supabase
      .from("orcamento_itens")
      .update({ multiplicador: m, preco_com_ipi: preco, multiplicador_antes_ajuste: null })
      .eq("id", i.id);
    if (error) return { erro: "Alguns itens não foram recalculados. Tente de novo." };
  }
  revalidatePath(`/orcamentos/${orcamentoId}`);
  const extra = mantidos ? ` Anéis e parafusos (${mantidos}) continuam com o multiplicador deles.` : "";
  return { ok: `Multiplicador aplicado em ${plural(itens.length - mantidos, "item", "itens")}.${extra}` };
}

/**
 * Desconto (0% a 5%) para TODOS os itens. Cada item mantém o PRÓPRIO multiplicador: o desconto só abaixa o preço.
 * (Antes o desconto ia junto com o multiplicador para todos e voltava itens com × 1,45 / × 1,33 para × 1,5.)
 */
export async function descontoParaTodos(
  orcamentoId: number,
  descontoPct: string,
): Promise<{ erro?: string; ok?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const desconto = lerDesconto(descontoPct);
  if (desconto === null) return { erro: "Desconto de 0% a 5%." };
  const supabase = await clienteServidor();
  const { data: itens } = await supabase
    .from("orcamento_itens")
    .select("id, custo_com_ipi, aliquota_ipi, multiplicador")
    .eq("orcamento_id", orcamentoId);
  if (!itens) return { erro: "Orçamento não encontrado." };
  for (const i of itens) {
    const preco = calcularPrecoItem({
      custoComIpi: Number(i.custo_com_ipi),
      multiplicador: Number(i.multiplicador),
      aliquotaIpi: Number(i.aliquota_ipi),
      desconto,
    }).precoComIpi;
    const { error } = await supabase
      .from("orcamento_itens")
      .update({ desconto, preco_com_ipi: preco })
      .eq("id", i.id);
    if (error) return { erro: "Não deu para aplicar o desconto. Este orçamento talvez não possa mais ser alterado." };
  }
  revalidatePath(`/orcamentos/${orcamentoId}`);
  return {
    ok: desconto
      ? `Desconto de ${Math.round(desconto * 100)}% aplicado em ${plural(itens.length, "item", "itens")}. Cada um manteve o seu multiplicador.`
      : `Desconto retirado de ${plural(itens.length, "item", "itens")}.`,
  };
}

/** "26.296,00", "R$ 24.000" ou "24000" → 24000. */
function lerValor(v: string): number | null {
  let t = String(v ?? "").replace(/R\$|\s/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  const n = Number(t);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

/**
 * Editar o TOTAL do orçamento (Victor, 25/11/2026): todos os itens sobem/descem na mesma proporção (só o multiplicador
 * de cada item muda; custo, desconto e encargos ficam). Não deixa ficar abaixo do custo.
 */
export async function ajustarTotal(orcamentoId: number, valor: string): Promise<{ erro?: string; ok?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const alvo = lerValor(valor);
  if (alvo === null) return { erro: "Digite o total (ex.: 24.000,00)." };
  const supabase = await clienteServidor();
  const { count: fixos } = await supabase
    .from("orcamento_itens")
    .select("id", { count: "exact", head: true })
    .eq("orcamento_id", orcamentoId)
    .not("preco_fixo", "is", null);
  if (fixos)
    return { erro: "Orçamento importado (preços do documento): mude o valor item a item, ou use a conta do sistema nos itens antes." };
  // Total com centavos (Victor, 11/12/2026): os itens passam a "não arredondar" para o total bater no centavo.
  const comCentavos = Math.round(alvo * 100) % 100 !== 0;
  if (comCentavos) {
    const { error } = await supabase.from("orcamento_itens").update({ sem_arredondar: true }).eq("orcamento_id", orcamentoId).eq("sem_arredondar", false);
    if (error) return { erro: "Não deu para alterar. Este orçamento talvez não possa mais ser alterado." };
  }
  // Multiplicador de começo de cada item (antes do primeiro "Editar total"), para o botão "Voltar ao começo".
  const comeco = new Map<number, number>();
  const ler = async (): Promise<ItemAjuste[] | null> => {
    const { data } = await supabase
      .from("orcamento_itens")
      .select("id, quantidade, custo_com_ipi, multiplicador, desconto, encargos, multiplicador_antes_ajuste, custo_jti, custo_jte, sem_arredondar")
      .eq("orcamento_id", orcamentoId);
    for (const i of data ?? []) comeco.set(i.id, i.multiplicador_antes_ajuste === null ? Number(i.multiplicador) : Number(i.multiplicador_antes_ajuste));
    return (data ?? []).map((i) => ({
      id: i.id,
      quantidade: Number(i.quantidade),
      custoComIpi: Number(i.custo_com_ipi),
      multiplicador: Number(i.multiplicador),
      desconto: Number(i.desconto),
      encargos: Number(i.encargos),
      extra: Number(i.custo_jti ?? 0) + Number(i.custo_jte ?? 0),
      semArredondar: i.sem_arredondar,
    }));
  };
  let itens = await ler();
  if (!itens?.length) return { erro: "Orçamento sem itens." };
  const antes = totalAtual(itens);
  const custo = Math.round(itens.reduce((a, i) => a + i.quantidade * i.custoComIpi, 0) * 100) / 100;
  if (alvo < custo)
    return { erro: `Abaixo do custo (${custo.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}). Não dá para vender por menos.` };
  // Duas passadas: o banco recalcula os encargos ao salvar; se mudaram desde que o item entrou, a segunda acerta.
  let total = antes;
  for (let passada = 0; passada < 2 && Math.abs(total - alvo) >= 0.005; passada++) {
    let r;
    try {
      r = ajustarParaTotal(itens, alvo);
    } catch (e) {
      return { erro: (e as Error).message };
    }
    for (const i of itens) {
      const m = r.multiplicadores.get(i.id)!;
      if (m === i.multiplicador) continue;
      const { error } = await supabase
        .from("orcamento_itens")
        .update({ multiplicador: m, preco_com_ipi: r.precos.get(i.id)!, multiplicador_antes_ajuste: comeco.get(i.id)! })
        .eq("id", i.id);
      if (error) return { erro: "Não deu para alterar. Este orçamento talvez não possa mais ser alterado." };
    }
    itens = (await ler()) ?? [];
    total = totalAtual(itens);
  }
  revalidatePath(`/orcamentos/${orcamentoId}`);
  const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const pct = ((total / antes - 1) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1, signDisplay: "always" });
  return {
    ok:
      `Total ${brl(antes)} → ${brl(total)} (${pct}% em todos os itens). Confira o lucro no quadro "Resultado líquido".` +
      (Math.abs(total - alvo) >= 0.01
        ? comCentavos
          ? ` Ficou ${brl(total)}: não deu para chegar no centavo exato com as quantidades dos itens.`
          : ` Ficou ${brl(total)} porque os preços são em reais inteiros.`
        : ""),
  };
}

/** Desfaz o "Editar total": cada item volta ao multiplicador de começo (Victor, 25/11/2026). */
export async function voltarTotalOriginal(orcamentoId: number): Promise<{ erro?: string; ok?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const supabase = await clienteServidor();
  const { data: itens } = await supabase
    .from("orcamento_itens")
    .select("id, multiplicador_antes_ajuste")
    .eq("orcamento_id", orcamentoId)
    .not("multiplicador_antes_ajuste", "is", null);
  if (!itens?.length) return { erro: "O total não foi editado." };
  for (const i of itens) {
    const { error } = await supabase
      .from("orcamento_itens")
      .update({ multiplicador: Number(i.multiplicador_antes_ajuste), multiplicador_antes_ajuste: null })
      .eq("id", i.id);
    if (error) return { erro: "Não deu para voltar. Este orçamento talvez não possa mais ser alterado." };
  }
  revalidatePath(`/orcamentos/${orcamentoId}`);
  const { data: depois } = await supabase.from("orcamento_itens").select("quantidade, preco_com_ipi").eq("orcamento_id", orcamentoId);
  const total = (depois ?? []).reduce((a, i) => a + Number(i.quantidade) * Number(i.preco_com_ipi), 0);
  return { ok: `Total voltou ao de começo: ${total.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}.` };
}

/**
 * Editar o VALOR UNITÁRIO de um item (Victor, 25/11/2026), igual ao "Editar total": só o multiplicador do item muda
 * (custo, desconto e encargos ficam). Valor em reais inteiros (fração sobe). Guarda o multiplicador de começo.
 */
export async function ajustarPrecoItem(itemId: number, valor: string): Promise<{ erro?: string; ok?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const lido = lerValor(valor);
  if (lido === null) return { erro: "Digite o valor unitário (ex.: 759,00)." };
  const supabase = await clienteServidor();
  // Item de orçamento importado (preço do documento): troca o preço direto (Victor, 14/12/2026).
  const { data: fixo } = await supabase.from("orcamento_itens").select("orcamento_id, preco_fixo").eq("id", itemId).single();
  if (fixo && fixo.preco_fixo !== null) {
    const novo = Math.round(lido * 100) / 100;
    const { error } = await supabase.from("orcamento_itens").update({ preco_fixo: novo, preco_com_ipi: novo }).eq("id", itemId);
    if (error) return { erro: "Não deu para alterar. Este orçamento talvez não possa mais ser alterado." };
    revalidatePath(`/orcamentos/${fixo.orcamento_id}`);
    return { ok: `Valor do item: ${novo.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}.` };
  }
  let orcId = 0;
  let alvo = 0;
  for (let passada = 0; passada < 2; passada++) {
    const { data: it } = await supabase
      .from("orcamento_itens")
      .select("orcamento_id, quantidade, custo_com_ipi, multiplicador, desconto, encargos, preco_com_ipi, multiplicador_antes_ajuste, custo_jti, custo_jte, sem_arredondar")
      .eq("id", itemId)
      .single();
    if (!it) return { erro: "Item não encontrado." };
    orcId = it.orcamento_id;
    // Item "não arredondar" aceita centavos; os demais sobem ao real inteiro.
    alvo = it.sem_arredondar ? Math.round(lido * 100) / 100 : Math.ceil(lido - 1e-9);
    if (Number(it.preco_com_ipi) === alvo) break;
    if (Number(it.custo_com_ipi) <= 0)
      return { erro: "Item sem custo: informe o custo c/ IPI no item e salve; depois ajuste o valor." };
    if (alvo < Number(it.custo_com_ipi))
      return { erro: `Abaixo do custo (${Number(it.custo_com_ipi).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}).` };
    const m = multiplicadorParaPreco(
      { id: itemId, quantidade: Number(it.quantidade), custoComIpi: Number(it.custo_com_ipi), multiplicador: Number(it.multiplicador), desconto: Number(it.desconto), encargos: Number(it.encargos), extra: Number(it.custo_jti ?? 0) + Number(it.custo_jte ?? 0), semArredondar: it.sem_arredondar },
      alvo,
    );
    if (m === null || m > 10) return { erro: "Não deu para chegar nesse valor com o custo deste item." };
    const { error } = await supabase
      .from("orcamento_itens")
      .update({
        multiplicador: m,
        preco_com_ipi: alvo,
        multiplicador_antes_ajuste: it.multiplicador_antes_ajuste === null ? Number(it.multiplicador) : Number(it.multiplicador_antes_ajuste),
      })
      .eq("id", itemId);
    if (error) return { erro: "Não deu para alterar. Este orçamento talvez não possa mais ser alterado." };
  }
  revalidatePath(`/orcamentos/${orcId}`);
  const fra = lido !== alvo ? " (preço em reais inteiros)" : "";
  return { ok: `Valor do item: ${alvo.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}${fra}.` };
}

/** Volta um item ao multiplicador de começo (antes de "Editar valor"/"Editar total"). */
export async function voltarPrecoItem(itemId: number): Promise<{ erro?: string; ok?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const supabase = await clienteServidor();
  const { data: it } = await supabase.from("orcamento_itens").select("orcamento_id, multiplicador_antes_ajuste").eq("id", itemId).single();
  if (!it || it.multiplicador_antes_ajuste === null) return { erro: "O valor deste item não foi editado." };
  const { data, error } = await supabase
    .from("orcamento_itens")
    .update({ multiplicador: Number(it.multiplicador_antes_ajuste), multiplicador_antes_ajuste: null })
    .eq("id", itemId)
    .select("preco_com_ipi")
    .single();
  if (error || !data) return { erro: "Não deu para voltar. Este orçamento talvez não possa mais ser alterado." };
  revalidatePath(`/orcamentos/${it.orcamento_id}`);
  return { ok: `Item voltou ao valor de começo: ${Number(data.preco_com_ipi).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}.` };
}

/**
 * Junta travada interna (JTI) / externa (JTE) do item com bolsa (Victor, 26–27/11/2026): marcar SOMA o valor da junta
 * (tabela PAM, mesmo DN, 1 por bolsa) no custo de cada unidade do item — o preço sobe junto e a descrição ganha
 * "C/ JTI". Tubo ponta-bolsa em metro: 1 junta por barra de 6 m (custo ÷ 6 por metro). Desmarcar tira o mesmo valor.
 */
export async function alternarJunta(itemId: number, tipo: TipoJunta, marcar: boolean): Promise<{ erro?: string; ok?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  if (tipo !== "JTI" && tipo !== "JTE") return { erro: "Tipo de junta inválido." };
  const supabase = await clienteServidor();
  const { data: it } = await supabase
    .from("orcamento_itens")
    .select("id, orcamento_id, descricao, unidade, quantidade, produto_id, aplicacao, custo_com_ipi, custo_jti, custo_jte, orcamentos(modalidade_custo, atual, status)")
    .eq("id", itemId)
    .maybeSingle();
  const orc = it?.orcamentos;
  if (!it || !orc || !orc.atual || !["RASCUNHO", "ENVIADO"].includes(orc.status)) return { erro: "Este orçamento não pode mais ser alterado." };
  const atual = tipo === "JTI" ? it.custo_jti : it.custo_jte;
  const sufixo = ` C/ ${tipo}`;
  if (!marcar) {
    if (atual === null) return { ok: `Item já está sem ${tipo}.` };
    const { error } = await supabase
      .from("orcamento_itens")
      .update({
        ...(tipo === "JTI" ? { custo_jti: null } : { custo_jte: null }),
        descricao: it.descricao.replace(sufixo, ""),
      })
      .eq("id", itemId);
    if (error) return { erro: "Não deu para tirar a junta. Tente de novo." };
    revalidatePath(`/orcamentos/${it.orcamento_id}`);
    return { ok: `${tipo} tirada do preço do item.` };
  }
  if (atual !== null) return { ok: `${tipo} já está no preço do item.` };
  let dnCad: number | null = null;
  if (it.produto_id) {
    const { data: p } = await supabase.from("produtos").select("dn").eq("id", it.produto_id).maybeSingle();
    dnCad = p?.dn == null ? null : Number(p.dn);
  }
  const bolsas = bolsasDoItem(it.descricao, dnCad);
  if (!bolsas.length) return { erro: "Este item não tem bolsa JGS." };
  const { data: tab } = await supabase
    .from("precos_vigentes")
    .select("codigo, descricao")
    .eq("marca", "PAM")
    .eq("modalidade", orc.modalidade_custo as "CIF" | "FOB")
    .like("descricao", tipo === "JTI" ? "ANEL-DE-TRAVA-INTERN%" : "KIT-DE-TRAV-EXT%");
  const faltam = bolsas.filter((b) => !(tab ?? []).some((t) => ehJuntaPam(tipo, t.descricao ?? "", b.dn)));
  if (faltam.length)
    return { erro: `A tabela PAM não tem ${tipo} DN ${faltam.map((f) => f.dn).join(", ")}${tipo === "JTE" ? " (a JTE só existe do DN 300 para cima)" : ""}.` };
  // Custo das juntas de UMA unidade do item (tubo em metro: por metro = juntas da barra ÷ comprimento da barra).
  let soma = 0;
  for (const b of bolsas) {
    const t = (tab ?? []).find((x) => ehJuntaPam(tipo, x.descricao ?? "", b.dn))!;
    const c = await custoTabela(supabase, "PAM", orc.modalidade_custo, t.codigo!, it.aplicacao);
    if (!c) return { erro: "Junta não encontrada na tabela vigente." };
    soma += c.custo * b.porPeca;
  }
  const tuboMetro = it.unidade === "M" && /^TUBO/i.test(it.descricao);
  const porUnidade = Math.round((tuboMetro ? soma / (bolsas[0]!.dn >= 700 ? 7 : 6) : soma) * 1e4) / 1e4;
  const { error } = await supabase
    .from("orcamento_itens")
    .update({
      // Só o valor da junta, sem impostos/encargos em cima (Victor, 27/11/2026): o banco soma direto no preço.
      ...(tipo === "JTI" ? { custo_jti: porUnidade } : { custo_jte: porUnidade }),
      descricao: it.descricao.includes(sufixo) ? it.descricao : it.descricao + sufixo,
    })
    .eq("id", itemId);
  if (error) return { erro: "Não deu para pôr a junta. Tente de novo." };
  revalidatePath(`/orcamentos/${it.orcamento_id}`);
  const q = bolsas.map((b) => `${b.porPeca} × DN ${b.dn}`).join(" + ");
  return { ok: `${tipo} somada no preço do item (${q} por ${tuboMetro ? "barra" : "peça"}; +${porUnidade.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} por ${it.unidade}, sem impostos em cima).` };
}


export async function removerItem(itemId: number): Promise<{ erro?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const supabase = await clienteServidor();
  const { data } = await supabase
    .from("orcamento_itens")
    .delete()
    .eq("id", itemId)
    .select("orcamento_id");
  if (!data?.length) return { erro: "Não deu para remover. Tente de novo." };
  // Renumera a ordem dos itens que ficaram.
  const orcId = data[0]!.orcamento_id;
  const { data: rest } = await supabase
    .from("orcamento_itens")
    .select("id, ordem")
    .eq("orcamento_id", orcId)
    .order("ordem");
  for (const [i, r] of (rest ?? []).entries())
    if (r.ordem !== i + 1)
      await supabase
        .from("orcamento_itens")
        .update({ ordem: i + 1 })
        .eq("id", r.id);
  revalidatePath(`/orcamentos/${orcId}`);
  return {};
}

/** "15" → "15"; "imediato" → "IMEDIATO"; vazio → null; outra coisa → false (inválido). */
function normalizarEntrega(v: string): string | null | false {
  const t = v.trim().toUpperCase();
  if (!t) return null;
  if (/^\d{1,3}$/.test(t)) return String(Number(t));
  if (t === "IMEDIATO" || t === "IMEDIATA") return "IMEDIATO";
  if (/^\d{1,3}\s*(A|-)\s*\d{1,3}$/.test(t)) return t.replace(/\s+/g, " ");
  return false;
}

/** Entrega igual para todos os itens ("15" ou "IMEDIATO"). */
export async function entregaParaTodos(
  orcamentoId: number,
  valor: string,
): Promise<{ erro?: string }> {
  await exigirVendas();
  const entrega = normalizarEntrega(valor);
  if (!entrega) return { erro: 'Dias (ex.: 15) ou "IMEDIATO".' };
  const supabase = await clienteServidor();
  const { error } = await supabase
    .from("orcamento_itens")
    .update({ entrega })
    .eq("orcamento_id", orcamentoId);
  if (error) return { erro: "Não foi possível salvar." };
  revalidatePath(`/orcamentos/${orcamentoId}`);
  return {};
}

/* ------------------------------------------------ Status e versões ------------------------------------------------ */

export async function mudarStatus(
  orcamentoId: number,
  status: "ENVIADO" | "APROVADO" | "PERDIDO" | "CANCELADO" | "RASCUNHO",
): Promise<{ erro?: string }> {
  await exigirVendas();
  const supabase = await clienteServidor();
  const { data, error } = await supabase
    .from("orcamentos")
    .update({ status })
    .eq("id", orcamentoId)
    .eq("atual", true)
    .select("id");
  if (error || !data?.length)
    return { erro: "Não deu para mudar a situação. Tente de novo." };
  revalidatePath(`/orcamentos/${orcamentoId}`);
  revalidatePath("/orcamentos");
  return {};
}

/** "Aprovado (vendeu)": cria o pedido, reserva o que sai do estoque e avisa a equipe. Vai direto para o pedido. */
export async function aprovarOrcamento(
  orcamentoId: number,
): Promise<{ erro?: string }> {
  await exigirVendas();
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("aprovar_orcamento", {
    orc: orcamentoId,
  });
  if (error || !data)
    return {
      erro:
        error?.message.replace(/\s*\(SQLSTATE.*$/, "") ||
        "Não deu para aprovar. Tente de novo.",
    };
  await enviarPushesPendentes();
  revalidatePath(`/orcamentos/${orcamentoId}`);
  revalidatePath("/orcamentos");
  revalidatePath("/pedidos");
  redirect(`/pedidos/${data}?novo=1`);
}

export async function novaVersao(
  orcamentoId: number,
): Promise<{ erro?: string }> {
  await exigirVendas();
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("nova_versao_orcamento", {
    orc: orcamentoId,
  });
  if (error || !data) return { erro: "A nova versão não foi criada. Tente de novo." };
  redirect(`/orcamentos/${data}`);
}

/** Apaga um orçamento feito errado (todas as versões). Não apaga aprovado. Fica registrado na auditoria. */
export async function apagarOrcamento(
  orcamentoId: number,
): Promise<{ erro?: string }> {
  await exigirVendas();
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("apagar_orcamento", {
    orc: orcamentoId,
  });
  if (error) {
    if (/aprovado/i.test(error.message))
      return {
        erro: "Orçamento aprovado não pode ser apagado. Marque como cancelado.",
      };
    if (/quem fez/i.test(error.message))
      return {
        erro: "Só quem fez o orçamento (ou Gerente/Admin) pode apagar.",
      };
    return { erro: "Não foi possível apagar." };
  }
  revalidatePath("/orcamentos");
  redirect("/orcamentos?apagado=1");
}

/* ------------------------------------------------ Tubo fabricado ------------------------------------------------ */

export interface PedidoTubo {
  orcamentoId: number;
  dn: number;
  extremidades: Extremidades;
  aba: boolean;
  pn: PN;
  comprimentoMm: number;
  aplicacao: "ÁGUA" | "ESGOTO";
  quantidade?: string;
}

export interface PreviaTubo {
  erro?: string;
  descricao?: string;
  custo?: number;
  preco?: number;
  detalhe?: string;
}

/** Como o tubo entra no orçamento: fabricação nossa (PAM) ou comprado da Angolini (acima de DN 700). */
interface ItemTubo {
  origem: "FABRICADO" | "AVULSO";
  marca: "MT" | "ANGOLINI";
  aliquotaIpi: number;
}

/**
 * Tubo com flanges ACIMA DE DN 700 = Angolini, por metro (Victor, 12/11/2026): R$/m × L + flanges + usinagem × 1,3,
 * + IPI 3,25% (coluna I "C/IPI" da planilha; Victor, 10/12/2026 — antes sem IPI), × 1,6 (padrão; configuração `multiplicador_tubo_angolini`). Valores da configuração `tubos_angolini` (aba "TUBOS - ANGOLINI" da planilha); padrão no pacote regras.
 */
async function calcularTuboAngolini(
  p: PedidoTubo,
): Promise<PreviaTubo & { multiplicador?: number } & Partial<ItemTubo>> {
  if (p.extremidades !== "FLANGE_FLANGE" && p.extremidades !== "FLANGE_PONTA")
    return { erro: "Acima de DN 700 (Angolini) só tem flange-flange ou flange-ponta." };
  if (p.aba)
    return { erro: "A planilha da Angolini não tem o custo da aba de vedação. Peça a cotação à Angolini e lance como item avulso." };
  if (p.pn !== 10) return { erro: "A planilha da Angolini é de flanges PN10." };
  if (!Number.isInteger(p.comprimentoMm) || p.comprimentoMm < 150 || p.comprimentoMm > 7000)
    return { erro: "Comprimento de 150 a 7.000 mm (número inteiro)." };
  const supabase = await clienteServidor();
  const { data: cfg } = await supabase
    .from("configuracoes")
    .select("chave, valor")
    .in("chave", ["tubos_angolini", "multiplicador_tubo_angolini"]);
  const tabela = (cfg?.find((c) => c.chave === "tubos_angolini")?.valor ?? TUBOS_ANGOLINI_PADRAO) as Record<string, CustoAngoliniDn>;
  const t = tabela[String(p.dn)];
  if (!t) return { erro: `DN ${p.dn} não está na planilha de tubos da Angolini.` };
  const mult = Number(cfg?.find((c) => c.chave === "multiplicador_tubo_angolini")?.valor ?? MULTIPLICADOR_TUBO_ANGOLINI);
  const custo = custoTuboAngoliniComIpi(p.extremidades, p.comprimentoMm, t);
  const preco = calcularPrecoItem({ custoComIpi: custo, multiplicador: mult, aliquotaIpi: IPI_TUBO_ANGOLINI }).precoComIpi;
  const flanges = p.extremidades === "FLANGE_FLANGE" ? "2 flanges" : "1 flange";
  return {
    descricao: descricaoTuboAngolini(p.extremidades, p.dn, p.comprimentoMm),
    custo,
    preco,
    multiplicador: mult,
    detalhe: `Angolini por metro: R$ ${t.metro.toLocaleString("pt-BR")}/m × ${(p.comprimentoMm / 1000).toLocaleString("pt-BR")} m + ${flanges} + usinagem × 1,3 + IPI 3,25% (× ${String(mult).replace(".", ",")})`,
    origem: "AVULSO",
    marca: "ANGOLINI",
    aliquotaIpi: IPI_TUBO_ANGOLINI,
  };
}

/** Calcula o tubo fabricado com os preços PAM vigentes (tubo base + flange avulso + solda + adicional) × 1,05. */
async function calcularTubo(
  p: PedidoTubo,
): Promise<PreviaTubo & { multiplicador?: number } & Partial<ItemTubo>> {
  if ((DNS_ANGOLINI as readonly number[]).includes(p.dn)) return calcularTuboAngolini(p);
  const supabase = await clienteServidor();
  const { data: orc } = await supabase
    .from("orcamentos")
    .select("multiplicador, modalidade_custo")
    .eq("id", p.orcamentoId)
    .maybeSingle();
  if (!orc) return { erro: "Orçamento não encontrado." };
  if (!DNS_FABRICADO.includes(p.dn as (typeof DNS_FABRICADO)[number]))
    return { erro: "DN não fabricado." };
  const erroL = validarComprimento(p.dn, p.comprimentoMm);
  if (erroL) return { erro: erroL };
  const config = {
    dn: p.dn,
    extremidades: p.extremidades,
    aba: p.aba,
    pn: p.pn,
    comprimentoMm: p.comprimentoMm,
  };
  const modalidade = orc.modalidade_custo;
  const { data: tubo } = await supabase
    .from("precos_vigentes")
    .select("preco_com_ipi")
    .eq("marca", "PAM")
    .eq("modalidade", modalidade)
    .eq("descricao", tuboBasePam(p.dn, p.aplicacao))
    .maybeSingle();
  if (!tubo)
    return {
      erro: `Tubo base ${tuboBasePam(p.dn, p.aplicacao)} não está na tabela PAM ${modalidade} vigente.`,
    };
  let flange: number | null = null;
  if (qtdFlanges(config) > 0) {
    const { data: fl } = await supabase
      .from("precos_vigentes")
      .select("descricao, preco_com_ipi")
      .eq("marca", "PAM")
      .eq("modalidade", modalidade)
      .in("descricao", flangeAvulsoPam(p.dn, p.pn));
    const ordem = flangeAvulsoPam(p.dn, p.pn);
    const achado = (fl ?? []).sort(
      (a, b) => ordem.indexOf(a.descricao!) - ordem.indexOf(b.descricao!),
    )[0];
    if (!achado)
      return {
        erro: `Flange PN${p.pn} DN${p.dn} não está na tabela PAM ${modalidade} vigente.`,
      };
    flange = Number(achado.preco_com_ipi);
  }
  try {
    const r = custoTuboConfigurado(config, {
      tuboPorMetro: Number(tubo.preco_com_ipi),
      flangeAvulso: flange,
    });
    // Tubo fabricado tem multiplicador próprio (configuração; padrão × 1,4 — proposta URBAN).
    const { data: cfgFab } = await supabase
      .from("configuracoes")
      .select("valor")
      .eq("chave", "multiplicador_fabricado")
      .maybeSingle();
    const mult = Number(cfgFab?.valor ?? MULTIPLICADOR_FABRICADO);
    const preco = calcularPrecoItem({
      custoComIpi: r.custo,
      multiplicador: mult,
      aliquotaIpi: 0.0325,
    }).precoComIpi;
    const partes = [`tubo ${p.comprimentoMm} mm`];
    if (r.qtdFlanges) partes.push(`${plural(r.qtdFlanges, "flange", "flanges")} c/ solda`);
    if (r.adicional) partes.push(`adicional R$ ${r.adicional}`);
    return {
      descricao: descricaoTuboFabricado(config),
      custo: r.custo,
      preco,
      multiplicador: mult,
      detalhe: `${partes.join(" + ")} + 5% (PAM ${modalidade})`,
    };
  } catch (e) {
    return { erro: (e as Error).message };
  }
}

export async function previaTuboFabricado(p: PedidoTubo): Promise<PreviaTubo> {
  await exigirVendas();
  const r = await calcularTubo(p);
  return {
    erro: r.erro,
    descricao: r.descricao,
    custo: r.custo,
    preco: r.preco,
    detalhe: r.detalhe,
  };
}

export async function adicionarTuboFabricado(
  p: PedidoTubo,
): Promise<{ erro?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const qtd = lerQuantidade(p.quantidade ?? "");
  if (qtd === null || qtd <= 0 || !Number.isInteger(qtd))
    return { erro: "Quantidade de tubos (número inteiro)." };
  const r = await calcularTubo(p);
  if (r.erro || r.custo === undefined)
    return { erro: r.erro ?? "Não deu para calcular. Confira as medidas." };
  const supabase = await clienteServidor();
  const { data: orc } = await supabase
    .from("orcamentos")
    .select("id, atual, status")
    .eq("id", p.orcamentoId)
    .maybeSingle();
  if (!orc || !orc.atual || !["RASCUNHO", "ENVIADO"].includes(orc.status))
    return { erro: "Este orçamento não pode mais ser alterado." };
  const { data: ult } = await supabase
    .from("orcamento_itens")
    .select("ordem")
    .eq("orcamento_id", orc.id)
    .order("ordem", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase.from("orcamento_itens").insert({
    orcamento_id: orc.id,
    ordem: (ult?.ordem ?? 0) + 1,
    origem: r.origem ?? "FABRICADO",
    marca: r.marca ?? "MT",
    descricao: r.descricao!,
    material: qtdFlanges(p) > 0 ? "FF" : "FFD",
    aplicacao: p.aplicacao,
    unidade: "UN",
    quantidade: qtd,
    custo_com_ipi: r.custo,
    aliquota_ipi: r.aliquotaIpi ?? 0.0325,
    multiplicador: r.multiplicador!,
    preco_com_ipi: r.preco!,
  });
  if (error) return { erro: "O tubo não entrou. Tente de novo." };
  revalidatePath(`/orcamentos/${orc.id}`);
  return {};
}

/* ------------------------------------------------ Importar lista (planilha) ------------------------------------------------ */

export interface ResultadoImportacaoItens {
  erro?: string;
  adicionados?: number;
  daTabela?: number;
  rejeitadas?: Array<{ linha: number; motivo: string }>;
}

/**
 * Importa uma lista de itens (xlsx ou csv). Para cada linha:
 *  - CÓDIGO que existe na tabela vigente → custo e descrição da tabela;
 *  - senão, descrição igual à de um item da tabela vigente → custo da tabela;
 *  - senão, usa o CUSTO (com IPI) informado na planilha (item avulso);
 *  - sem nada disso → recusada, com o motivo.
 */
export async function importarItensPlanilha(
  _: ResultadoImportacaoItens,
  form: FormData,
): Promise<ResultadoImportacaoItens> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const orcamentoId = Number(form.get("orcamento_id"));
  const arquivo = form.get("arquivo");
  if (!(arquivo instanceof File) || !arquivo.size)
    return { erro: "Escolha a planilha (.xlsx ou .csv)." };
  if (arquivo.size > 5 * 1024 * 1024)
    return { erro: "Arquivo grande demais (máx. 5 MB)." };

  let lista;
  try {
    const linhas = /\.csv$/i.test(arquivo.name)
      ? lerCsv(await arquivo.text())
      : await lerLinhasXlsx(Buffer.from(await arquivo.arrayBuffer()));
    lista = lerListaItens(linhas);
  } catch (e) {
    return { erro: (e as Error).message };
  }
  if (!lista.itens.length)
    return {
      erro: "Nenhum item válido na planilha.",
      rejeitadas: lista.rejeitadas,
    };

  const supabase = await clienteServidor();
  const { data: orc } = await supabase
    .from("orcamentos")
    .select("id, multiplicador, modalidade_custo, atual, status")
    .eq("id", orcamentoId)
    .maybeSingle();
  if (!orc || !orc.atual || !["RASCUNHO", "ENVIADO"].includes(orc.status))
    return { erro: "Este orçamento não pode mais ser alterado." };

  // Busca de uma vez os itens das tabelas vigentes por código e por descrição.
  const codigos = [
    ...new Set(lista.itens.map((i) => i.codigo).filter(Boolean)),
  ] as string[];
  const descricoes = [
    ...new Set(lista.itens.map((i) => i.descricao.toUpperCase())),
  ];
  const [{ data: porCodigo }, { data: porDescricao }] = await Promise.all([
    codigos.length
      ? supabase.from("precos_vigentes").select("*").in("codigo", codigos)
      : Promise.resolve({ data: [] }),
    supabase.from("precos_vigentes").select("*").in("descricao", descricoes),
  ]);
  const vale = (p: { marca: string | null; modalidade: string | null }) =>
    p.marca !== "PAM" || p.modalidade === orc.modalidade_custo;
  const mapaCodigo = new Map(
    (porCodigo ?? []).filter(vale).map((p) => [p.codigo, p]),
  );
  const mapaDesc = new Map(
    (porDescricao ?? []).filter(vale).map((p) => [p.descricao, p]),
  );

  const rejeitadas = [...lista.rejeitadas];
  const mult = Number(orc.multiplicador);
  const { data: ult } = await supabase
    .from("orcamento_itens")
    .select("ordem")
    .eq("orcamento_id", orc.id)
    .order("ordem", { ascending: false })
    .limit(1)
    .maybeSingle();
  let ordem = ult?.ordem ?? 0;
  let daTabela = 0;
  const novos = [];
  for (const i of lista.itens) {
    const aplicacao = i.aplicacao ?? "ÁGUA";
    const t =
      (i.codigo && mapaCodigo.get(i.codigo)) ||
      mapaDesc.get(i.descricao.toUpperCase());
    let custo: number;
    let ipi: number;
    let descricao = i.descricao.toLocaleUpperCase("pt-BR");
    let marca: string | null = null;
    let codigo: string | null = null;
    if (t) {
      ({ custo, ipi } = custoItemTabela(t, aplicacao));
      descricao = t.descricao!;
      marca = t.marca;
      codigo = t.codigo;
      daTabela++;
    } else if (i.custo !== null) {
      custo = i.custo;
      ipi = i.ipi ?? 0.0325;
    } else {
      rejeitadas.push({
        linha: i.linha,
        motivo: `"${i.descricao}": sem custo na planilha e não achado nas tabelas vigentes`,
      });
      continue;
    }
    const preco = calcularPrecoItem({
      custoComIpi: custo,
      multiplicador: mult,
      aliquotaIpi: ipi,
    }).precoComIpi;
    novos.push({
      orcamento_id: orc.id,
      ordem: ++ordem,
      origem: t ? "TABELA" : "AVULSO",
      marca,
      codigo_fornecedor: codigo,
      descricao,
      aplicacao,
      unidade: t ? (t.unidade === "M" ? "M" : i.unidade) : i.unidade,
      quantidade: i.quantidade,
      custo_com_ipi: custo,
      aliquota_ipi: ipi,
      multiplicador: mult,
      preco_com_ipi: preco,
    });
  }
  if (novos.length) {
    const { error } = await supabase.from("orcamento_itens").insert(novos);
    if (error) return { erro: "Os itens não foram gravados. Tente de novo.", rejeitadas };
  }
  revalidatePath(`/orcamentos/${orc.id}`);
  return { adicionados: novos.length, daTabela, rejeitadas };
}

/**
 * Muda a margem sobre o custo do orçamento todo (Victor, 09/12/2026: "coloca aqui do lado para alterar a % da margem",
 * no card do Resultado). Preço de cada item = custo × (1 + %); vazio = volta à conta com lucro de 10%.
 * O banco recalcula os itens (e desfaz valores editados à mão).
 */
export async function mudarMargem(orcamentoId: number, texto: string): Promise<{ erro?: string; ok?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const t = texto.replace("%", "").replace(",", ".").trim();
  let dados: { margem_por_grupo: boolean; margem_custo: number | null };
  if (t === "") dados = { margem_por_grupo: false, margem_custo: null };
  else {
    const m = Number(t);
    if (!Number.isFinite(m) || m < 0 || m > 500) return { erro: "Informe a margem de 0 a 500% (ex.: 60)." };
    dados = { margem_por_grupo: true, margem_custo: Math.round((1 + m / 100) * 10000) / 10000 };
  }
  const supabase = await clienteServidor();
  const { data: orc, error } = await supabase
    .from("orcamentos")
    .update(dados)
    .eq("id", orcamentoId)
    .eq("atual", true)
    .in("status", ["RASCUNHO", "ENVIADO"])
    .select("id")
    .maybeSingle();
  if (error || !orc) return { erro: "Não deu para mudar a margem. Confira se você está na versão atual e se o orçamento ainda pode ser alterado." };
  revalidatePath(`/orcamentos/${orcamentoId}`);
  const { data: depois } = await supabase.from("orcamento_itens").select("quantidade, preco_com_ipi").eq("orcamento_id", orcamentoId);
  const total = (depois ?? []).reduce((a, i) => a + Number(i.quantidade) * Number(i.preco_com_ipi), 0);
  const novo = total.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  return { ok: t === "" ? `Preço voltou à conta com lucro de 10%: total ${novo}.` : `Margem de ${t.replace(".", ",")}% aplicada: total ${novo}.` };
}

/** Liga/desliga o arredondamento do preço do item (Victor, 11/12/2026): desligado = preço com centavos. */
export async function alternarArredondar(itemId: number, semArredondar: boolean): Promise<{ erro?: string; ok?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const supabase = await clienteServidor();
  const { data: it } = await supabase
    .from("orcamento_itens")
    .select("id, orcamento_id, orcamentos(atual, status)")
    .eq("id", itemId)
    .maybeSingle();
  const orc = it?.orcamentos;
  if (!it || !orc || !orc.atual || !["RASCUNHO", "ENVIADO"].includes(orc.status)) return { erro: "Este orçamento não pode mais ser alterado." };
  const { error } = await supabase.from("orcamento_itens").update({ sem_arredondar: semArredondar }).eq("id", itemId);
  if (error) return { erro: "Não deu para mudar o arredondamento. Tente de novo." };
  revalidatePath(`/orcamentos/${it.orcamento_id}`);
  return { ok: semArredondar ? "Preço do item com centavos (sem arredondar)." : "Preço do item arredondado para cima." };
}

/** Esconde o IPI do item na proposta (Victor, 16/12/2026): só a apresentação do PDF; o preço não muda. */
export async function alternarEsconderIpi(itemId: number, esconder: boolean): Promise<{ erro?: string; ok?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const supabase = await clienteServidor();
  const { data: it } = await supabase
    .from("orcamento_itens")
    .select("id, orcamento_id, orcamentos(atual, status)")
    .eq("id", itemId)
    .maybeSingle();
  const orc = it?.orcamentos;
  if (!it || !orc || !orc.atual || !["RASCUNHO", "ENVIADO"].includes(orc.status)) return { erro: "Este orçamento não pode mais ser alterado." };
  const { error } = await supabase.from("orcamento_itens").update({ esconder_ipi: esconder }).eq("id", itemId);
  if (error) return { erro: "Não deu para mudar. Tente de novo." };
  revalidatePath(`/orcamentos/${it.orcamento_id}`);
  return { ok: esconder ? "IPI escondido na proposta deste item." : "IPI volta a aparecer na proposta." };
}

/** Item importado volta à conta do sistema (custo × margem): tira o preço do documento (Victor, 14/12/2026). */
export async function soltarPrecoFixo(itemId: number): Promise<{ erro?: string; ok?: string }> {
  try {
    await exigirVendas();
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const supabase = await clienteServidor();
  const { data: it } = await supabase.from("orcamento_itens").select("orcamento_id, custo_com_ipi").eq("id", itemId).single();
  if (!it) return { erro: "Item não encontrado." };
  if (Number(it.custo_com_ipi) <= 0) return { erro: "Informe o custo c/ IPI do item antes." };
  const { data: orc } = await supabase.from("orcamentos").select("margem_custo").eq("id", it.orcamento_id).single();
  // Item importado entrou com multiplicador 1: aplica a margem do orçamento (o gatilho recalcula encargos e preço).
  const { data: enc } = await supabase.from("orcamento_itens").select("encargos").eq("id", itemId).single();
  const margem = Number(orc?.margem_custo ?? 1.55);
  const { error } = await supabase
    .from("orcamento_itens")
    .update({ preco_fixo: null, multiplicador: Math.round(margem * (1 - Number(enc?.encargos ?? 0)) * 1e10) / 1e10, preco_com_ipi: 0 })
    .eq("id", itemId);
  if (error) return { erro: "Não deu para alterar. Este orçamento talvez não possa mais ser alterado." };
  revalidatePath(`/orcamentos/${it.orcamento_id}`);
  return { ok: "O item passou a usar a conta do sistema." };
}
