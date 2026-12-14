import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { ESFORCO_PADRAO, MODELO_PADRAO, MODELOS_IA, type EsforcoIa, type ModeloIa } from "./opcoes";

/**
 * Lê um orçamento feito FORA do sistema (PDF ou planilha) e devolve cabeçalho e itens exatamente como estão no
 * documento (Victor, 14/12/2026). Não busca nada nas tabelas nem recalcula preço: copia.
 */

const ItemSchema = z.object({
  descricao: z.string().describe("Descrição do item exatamente como no documento"),
  unidade: z.string().describe("Unidade como no documento (UN, M, PÇ, KG…); 'UN' se não houver"),
  quantidade: z.number().describe("Quantidade"),
  preco_unitario: z.number().describe("Valor unitário FINAL do item (com IPI, se o documento mostrar com e sem IPI)"),
  ipi_pct: z.number().nullable().describe("Alíquota de IPI em % se o documento informar (ex.: 3.25); senão null"),
  total_linha: z.number().nullable().describe("Total da linha como aparece no documento; null se não houver"),
  prazo_entrega: z.string().nullable().describe("Prazo de entrega do item, se houver"),
});

const OrcamentoSchema = z.object({
  cliente_nome: z.string().nullable(),
  cliente_documento: z.string().nullable().describe("CNPJ ou CPF do CLIENTE (não o da empresa que emitiu)"),
  cliente_ie: z.string().nullable(),
  cliente_cidade: z.string().nullable(),
  cliente_uf: z.string().nullable().describe("UF com 2 letras"),
  contato: z.string().nullable(),
  telefone: z.string().nullable(),
  email: z.string().nullable(),
  numero_proposta: z.string().nullable().describe("Número da proposta/orçamento no documento"),
  data: z.string().nullable().describe("Data do documento (DD/MM/AAAA)"),
  obra: z.string().nullable(),
  entrega_local: z.string().nullable(),
  entrega_cidade: z.string().nullable(),
  entrega_uf: z.string().nullable(),
  condicao_pagamento: z.string().nullable(),
  prazo_entrega: z.string().nullable(),
  frete: z.string().nullable().describe("CIF ou FOB (com o texto do documento)"),
  validade_dias: z.number().int().nullable(),
  total_documento: z.number().nullable().describe("Valor total da proposta como impresso"),
  itens: z.array(ItemSchema).min(1).describe("Todos os itens, na mesma ordem do documento; linha repetida fica repetida"),
});

export type OrcamentoExterno = z.infer<typeof OrcamentoSchema>;

const SISTEMA = `Você copia orçamentos/propostas comerciais de materiais de saneamento (tubos, conexões, válvulas de ferro
fundido) para um sistema. Leia o documento e chame entregar_orcamento UMA vez com os dados.
Regras:
- Copie, não invente nem corrija: descrição, quantidade e valor unitário exatamente como no documento.
- Se houver valor unitário com e sem IPI, use o COM IPI (valor final ao cliente). Valores com 2 casas.
- Mantenha a ordem e as linhas repetidas. Não some linhas iguais. Ignore linhas de subtotal/total/frete.
- O cliente é o DESTINATÁRIO da proposta, não a empresa emissora (MT Saneamento / V E Gomes Araújo).
- Campos que não existem no documento: null.`;

export async function lerOrcamentoExterno(
  entrada: { pdfBase64?: string; texto?: string },
  cfg: { modelo: ModeloIa; esforco: EsforcoIa } = { modelo: MODELO_PADRAO, esforco: ESFORCO_PADRAO },
): Promise<OrcamentoExterno> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("A IA ainda não está configurada: falta a chave ANTHROPIC_API_KEY nas variáveis da Vercel.");
  }
  const client = new Anthropic({ maxRetries: 2 });
  let resultado: OrcamentoExterno | null = null;
  const entregar = betaZodTool({
    name: "entregar_orcamento",
    description: "Entrega o orçamento lido (cabeçalho e todos os itens). Chame uma única vez.",
    inputSchema: OrcamentoSchema,
    run: async (o) => {
      resultado = o;
      return "Recebido. Responda só 'pronto'.";
    },
  });

  const conteudo: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (entrada.pdfBase64)
    conteudo.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: entrada.pdfBase64 } });
  conteudo.push({
    type: "text",
    text: entrada.texto ? `Planilha do orçamento (células separadas por " | "):\n\n${entrada.texto}` : "Orçamento no PDF anexo.",
  });

  const fallback = MODELOS_IA[cfg.modelo].fallback
    ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
    : {};
  const final = await client.beta.messages.toolRunner({
    model: cfg.modelo,
    max_tokens: 16000,
    max_iterations: 4,
    thread: false,
    ...fallback,
    output_config: { effort: cfg.esforco },
    system: [{ type: "text", text: SISTEMA }],
    tools: [entregar],
    messages: [{ role: "user", content: conteudo }],
  });
  if (final.stop_reason === "refusal") throw new Error("A IA recusou ler este documento.");
  if (!resultado) throw new Error("A IA não conseguiu ler o orçamento. Confira o arquivo e tente de novo.");
  return resultado;
}
