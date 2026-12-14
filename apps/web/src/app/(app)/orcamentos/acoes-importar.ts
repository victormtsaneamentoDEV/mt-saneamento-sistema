"use server";

import Anthropic from "@anthropic-ai/sdk";
import { redirect } from "next/navigation";
import { lerAbasXlsx } from "@mt-saneamento/importacao/ler-linhas";
import { lerConfigIa } from "@/lib/ia/opcoes";
import { lerOrcamentoExterno, type OrcamentoExterno } from "@/lib/ia/ler-orcamento-externo";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { Database } from "@/lib/supabase/tipos-banco";
import type { ClienteBusca } from "./acoes";

/**
 * Orçamento feito fora do sistema (Victor, 14/12/2026): arrasta o PDF ou o Excel, a IA copia cabeçalho e itens, o
 * vendedor confere e o sistema cria o orçamento com os PREÇOS DO DOCUMENTO (preco_fixo). Depois segue o caminho
 * normal (Enviado, Aprovado, pedido).
 */

const MAX_ARQUIVO = 8 * 1024 * 1024;
const VENDE = ["admin", "gerente", "vendas"];

export interface LeituraExterna {
  erro?: string;
  dados?: OrcamentoExterno;
  cliente?: ClienteBusca | null;
  arquivo?: string;
}

const celula = (v: unknown): string => {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toLocaleDateString("pt-BR");
  if (typeof v === "object") {
    const o = v as { result?: unknown; text?: unknown; richText?: Array<{ text: string }> };
    if (o.result !== undefined) return celula(o.result);
    if (o.richText) return o.richText.map((r) => r.text).join("");
    if (o.text !== undefined) return String(o.text);
    return "";
  }
  return String(v).trim();
};

export async function lerOrcamentoDeFora(fd: FormData): Promise<LeituraExterna> {
  const s = await exigirSessaoAtiva();
  if (!VENDE.includes(s.papel)) return { erro: "Só Vendas, Gerente e Admin importam orçamentos." };
  const arquivo = fd.get("arquivo");
  if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: "Escolha o PDF ou a planilha do orçamento." };
  if (arquivo.size > MAX_ARQUIVO) return { erro: "Arquivo muito grande (máximo 8 MB)." };

  const nome = arquivo.name;
  const buf = Buffer.from(await arquivo.arrayBuffer());
  let entrada: { pdfBase64?: string; texto?: string };
  if (/\.pdf$/i.test(nome) || arquivo.type === "application/pdf") {
    entrada = { pdfBase64: buf.toString("base64") };
  } else if (/\.xlsx$/i.test(nome)) {
    try {
      const abas = await lerAbasXlsx(buf);
      const texto = abas
        .map((a) => {
          const linhas = a.linhas
            .map((l) => l.map(celula).join(" | ").replace(/( \| )+$/, ""))
            .filter((l) => l.replace(/[| ]/g, "") !== "");
          return linhas.length ? `### Aba: ${a.nome}\n${linhas.join("\n")}` : "";
        })
        .filter(Boolean)
        .join("\n\n")
        .slice(0, 120000);
      if (!texto) return { erro: "A planilha está vazia." };
      entrada = { texto };
    } catch {
      return { erro: "Não consegui abrir a planilha. Salve como .xlsx e tente de novo." };
    }
  } else if (/\.xls$/i.test(nome)) {
    return { erro: "Planilha .xls antiga: abra no Excel e salve como .xlsx (ou exporte em PDF)." };
  } else {
    return { erro: "Envie o orçamento em PDF ou Excel (.xlsx)." };
  }

  const supabase = await clienteServidor();
  const { data: cfgs } = await supabase.from("configuracoes").select("chave, valor").in("chave", ["ia_modelo", "ia_esforco"]);
  const cfgMap = new Map((cfgs ?? []).map((c) => [c.chave, c.valor]));
  const cfg = lerConfigIa(cfgMap.get("ia_modelo"), cfgMap.get("ia_esforco"));

  let dados: OrcamentoExterno;
  try {
    dados = await lerOrcamentoExterno(entrada, cfg);
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return { erro: "A chave da IA (ANTHROPIC_API_KEY) é inválida." };
    if (e instanceof Anthropic.RateLimitError) return { erro: "A IA está ocupada (limite de uso). Tente de novo em 1 minuto." };
    if (e instanceof Anthropic.APIError) return { erro: `A IA não respondeu (erro ${e.status ?? "de conexão"}). Tente de novo.` };
    return { erro: (e as Error).message || "Não consegui ler o orçamento." };
  }
  console.info("Orçamento de fora lido", { usuario: s.usuarioId, itens: dados.itens.length });

  // Cliente: acha pelo CNPJ/CPF (nunca duplica); senão pelo nome exato.
  let cliente: ClienteBusca | null = null;
  const doc = (dados.cliente_documento ?? "").replace(/\D/g, "");
  const termo = doc.length === 11 || doc.length === 14 ? doc : (dados.cliente_nome ?? "").trim();
  if (termo.length >= 3) {
    const { data } = await supabase.rpc("buscar_clientes", { termo }).range(0, 4);
    const achado = (data ?? []).find((c) =>
      doc ? (c.documento ?? "").replace(/\D/g, "") === doc : c.razao_social.trim().toUpperCase() === termo.toUpperCase(),
    );
    if (achado)
      cliente = {
        id: achado.id,
        razao_social: achado.razao_social,
        documento: achado.documento,
        cidade: achado.cidade,
        uf: achado.uf,
        contato: achado.contato,
        contribuinte_icms: achado.contribuinte_icms,
      };
  }
  return { dados, cliente, arquivo: nome };
}

export interface ItemConferido {
  descricao: string;
  unidade: string;
  quantidade: number;
  preco: number;
  ipi: number | null;
  prazo: string | null;
}

const txt = (v: string | null | undefined, max = 300) => {
  const t = (v ?? "").trim();
  return t ? t.slice(0, max) : null;
};

/** Cria o orçamento com o que o vendedor conferiu na tela. */
export async function criarOrcamentoDeFora(entrada: {
  dados: OrcamentoExterno;
  itens: ItemConferido[];
  clienteId: number | null;
  cadastrarCliente: boolean;
  arquivo: string;
}): Promise<{ erro?: string }> {
  const s = await exigirSessaoAtiva();
  if (!VENDE.includes(s.papel)) return { erro: "Só Vendas, Gerente e Admin importam orçamentos." };
  const d = entrada.dados;
  const itens = entrada.itens.filter((i) => i.descricao.trim());
  if (!itens.length) return { erro: "Nenhum item para importar." };
  for (const [k, i] of itens.entries()) {
    if (!(i.quantidade > 0)) return { erro: `Item ${k + 1}: quantidade inválida.` };
    if (!(i.preco >= 0)) return { erro: `Item ${k + 1}: valor unitário inválido.` };
    if (i.ipi !== null && (i.ipi < 0 || i.ipi > 30)) return { erro: `Item ${k + 1}: IPI inválido.` };
  }
  const supabase = await clienteServidor();

  let clienteId = entrada.clienteId;
  if (!clienteId && entrada.cadastrarCliente && txt(d.cliente_nome)) {
    const doc = (d.cliente_documento ?? "").replace(/\D/g, "");
    const uf = (d.cliente_uf ?? "").trim().toUpperCase();
    const { data, error } = await supabase
      .from("clientes")
      .insert({
        razao_social: txt(d.cliente_nome)!.toUpperCase(),
        documento: doc.length === 11 || doc.length === 14 ? doc : null,
        ie: txt(d.cliente_ie, 30),
        cidade: txt(d.cliente_cidade, 80)?.toUpperCase() ?? null,
        uf: /^[A-Z]{2}$/.test(uf) ? uf : null,
      })
      .select("id")
      .single();
    if (error)
      return {
        erro: /duplicate|unique/.test(error.message)
          ? "Já existe cliente com esse CNPJ/CPF. Escolha o cliente cadastrado."
          : "O cliente não foi cadastrado. Tente de novo.",
      };
    clienteId = data.id;
  }

  const { data: id, error } = await supabase.rpc("criar_orcamento", { cliente: clienteId ?? undefined });
  if (error || !id) return { erro: "O orçamento não foi criado. Tente de novo." };

  const ufEntrega = (d.entrega_uf ?? "").trim().toUpperCase();
  const frete = (d.frete ?? "").toUpperCase();
  const cab: Record<string, string | number | null> = {
    importado_de: entrada.arquivo.slice(0, 200),
    numero_proposta: txt(d.numero_proposta, 60),
    obra: txt(d.obra),
    contato: txt(d.contato, 120),
    telefone: txt(d.telefone, 60),
    email: txt(d.email, 200),
    entrega_local: txt(d.entrega_local),
    entrega_cidade: txt(d.entrega_cidade, 80),
    condicao_pagamento: txt(d.condicao_pagamento),
    prazo_entrega: txt(d.prazo_entrega),
    frete: /FOB/.test(frete) ? "FOB" : /CIF/.test(frete) ? "CIF" : null,
    validade_dias: d.validade_dias && d.validade_dias > 0 && d.validade_dias < 366 ? d.validade_dias : null,
  };
  if (/^[A-Z]{2}$/.test(ufEntrega)) cab.entrega_uf = ufEntrega;
  if (!clienteId && txt(d.cliente_nome)) {
    cab.cliente_nome = txt(d.cliente_nome)!.toUpperCase();
    cab.cliente_documento = (d.cliente_documento ?? "").replace(/\D/g, "") || null;
  }
  const limpo = Object.fromEntries(Object.entries(cab).filter(([, v]) => v !== null));
  const { error: e1 } = await supabase.from("orcamentos").update(limpo as Database["public"]["Tables"]["orcamentos"]["Update"]).eq("id", id);
  if (e1) console.error("importar orçamento: cabeçalho", e1.message);

  const { error: e2 } = await supabase.from("orcamento_itens").insert(
    itens.map((i, k) => ({
      orcamento_id: id,
      ordem: k + 1,
      origem: "AVULSO",
      descricao: i.descricao.trim().toLocaleUpperCase("pt-BR").slice(0, 500),
      unidade: (i.unidade.trim() || "UN").toUpperCase().slice(0, 10),
      quantidade: i.quantidade,
      custo_com_ipi: 0,
      aliquota_ipi: i.ipi === null ? 0.0325 : i.ipi / 100,
      multiplicador: 1,
      preco_com_ipi: Math.round(i.preco * 100) / 100,
      preco_fixo: Math.round(i.preco * 100) / 100,
      sem_arredondar: true,
      entrega: txt(i.prazo, 60),
    })),
  );
  if (e2) {
    console.error("importar orçamento: itens", e2.message);
    await supabase.rpc("apagar_orcamento", { orc: id });
    return { erro: "Os itens não entraram. Tente de novo." };
  }
  redirect(`/orcamentos/${id}`);
}
