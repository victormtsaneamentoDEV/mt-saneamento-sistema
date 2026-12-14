import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

/**
 * Agente "orçamentista": lê o pedido do cliente (texto, PDF ou foto) e monta um RASCUNHO de itens usando
 * as mesmas buscas do orçamento (tabelas PAM/Angolini + estoque) e a mesma calculadora de tubo fabricado.
 * Ele NÃO grava nada: devolve a proposta de itens, e o vendedor escolhe o que entra no orçamento.
 */

import { ESFORCO_PADRAO, MODELO_PADRAO, MODELOS_IA, type EsforcoIa, type ModeloIa } from "./opcoes";

export { ESFORCOS_IA, lerConfigIa, MODELOS_IA } from "./opcoes";

const Extremidades = z.enum(["FLANGE_FLANGE", "FLANGE_PONTA", "FLANGE_BOLSA", "PONTA_PONTA", "PONTA_BOLSA"]);
const Aplicacao = z.enum(["ÁGUA", "ESGOTO"]);

const TuboSchema = z.object({
  dn: z.number().int().describe("DN em mm (80, 100, 150, 200, 250, 300, 350, 400, 450, 500, 600 ou 700)"),
  extremidades: Extremidades,
  comprimento_mm: z.number().int().describe("Comprimento da peça em milímetros (150 a 6000)"),
  aba: z.boolean().describe("true se tiver aba de vedação (puddle flange)"),
  pn: z.union([z.literal(10), z.literal(16), z.literal(25)]).describe("Classe de pressão dos flanges; 10 se não informado"),
});

const ItemPropostoSchema = z.object({
  pedido: z.string().describe("O que o cliente pediu nessa linha, resumido (ex.: '3 curvas 90 bolsa DN 200')"),
  tipo: z.enum(["catalogo", "tubo_fabricado", "nao_encontrado"]),
  chave: z.string().nullable().describe("Para tipo 'catalogo': a chave EXATA de um resultado de buscar_itens. Senão null."),
  tubo: TuboSchema.nullable().describe("Para tipo 'tubo_fabricado': a configuração usada em calcular_tubo_fabricado. Senão null."),
  descricao: z.string().describe("Descrição do item escolhido (como veio da busca/cálculo) ou, se não encontrado, como o cliente pediu"),
  quantidade: z.number().positive().describe("Quantidade na unidade do item escolhido (tubo da tabela PAM é em METROS)"),
  aplicacao: Aplicacao,
  confianca: z.enum(["alta", "media", "baixa"]),
  observacao: z.string().describe("Curta, em português: dúvida, suposição feita ou motivo de não ter achado. Vazio se nada a dizer."),
});
export type ItemProposto = z.infer<typeof ItemPropostoSchema>;

const SISTEMA = `Você é o orçamentista da MT Saneamento (Cuiabá/MT), distribuidora de tubos, conexões e válvulas de ferro fundido (PAM Saint-Gobain, Angolini) e acessórios.
Sua tarefa: ler o pedido do cliente e montar um rascunho de itens para o vendedor revisar. Você não define preços nem grava nada.

Como trabalhar:
1. Separe o pedido em linhas (item + DN + quantidade + aplicação). Água é o padrão; use ESGOTO só quando o pedido disser esgoto/reúso.
2. Para cada linha, use buscar_itens com termos curtos no padrão das tabelas (código + DN), por exemplo:
   - curva 90° bolsas JGS → "C90JGS 200"; curva 45° → "C45JGS"; 22° → "C22JGS"; 11° → "C11JGS"
   - curva com flanges → "C90FF 200" (DN até 150 aparece como C90FF.10/16)
   - tê bolsas → "TJGS 200 200"; tê de redução → "TJGS 200 100"; tê flanges → "TFF 200 200"
   - luva bolsas → "LJGS 200"; luva de correr → "LCRJM 200"; redução ponta-bolsa → "RPBJGS 200 100"; redução flanges → "RFF 200 150"
   - junta de desmontagem → "JDTA 100"; extremidade flange-bolsa → "EFJGS 200"; flange cego → "FC 100"; toco com flanges → "TOF 100 250"
   - válvula gaveta Euro 23 flangeada → "R23F 200"; Euro 25 com bolsas → "R25BJGS 200"; tampão TD5 → "TD5 100"
   - anel/arruela de borracha ABF → "ANEL ABF DN 200"; parafuso → "PARAFUSO 16/80" ou "20/90"; colar de tomada → "COLAR TOMADA 100"
   - tubo ponta-bolsa em barra inteira (6 m) → "TK9JGSAZ 200 6000" (água) ou "TUBINTK9 200 6000" (esgoto). K7 pedido em DN 100 ou menor vira K9.
   Se não achar, tente outra grafia (sem sufixo, com _NG, só o código). Prefira a versão sem sufixo ou "_NG" (normal); evite versões especiais (_VG, EPDM, XP, SP) a menos que o pedido peça.
3. Tubos de ferro fundido com comprimento sob medida (ex.: "tubo flange-ponta DN 200 x 2,30 m", "toco", "carretel", "ponta e flange 500 mm") são TUBO FABRICADO: use calcular_tubo_fabricado (extremidades: FLANGE_FLANGE, FLANGE_PONTA, FLANGE_BOLSA, PONTA_PONTA, PONTA_BOLSA; comprimento em mm; PN 10 se não informado). Se o cálculo der erro, marque nao_encontrado com o motivo. NUNCA use os tubos prontos da tabela PAM (TUBO-FL, TUBO-FP, TUBO-FB, TUBO-CILIND): tubo flangeado é sempre fabricado.
4. Tubo da tabela PAM é vendido por METRO: "10 barras de 6 m" = quantidade 60. Demais itens em unidades.
5. Escolha sempre um resultado REAL das ferramentas. Nunca invente chave, código ou descrição. Na dúvida entre duas opções, escolha a mais comum e explique na observação com confiança "media" ou "baixa".
6. Itens que não estão no catálogo (motobomba, medidor eletromagnético, PVC, peças em polegadas etc.): tipo nao_encontrado, com observação curta.
7. No final, chame propor_itens UMA vez com todos os itens, na ordem do pedido. Depois responda só "pronto".`;

export interface FerramentasOrcamento {
  buscarItens: (termo: string) => Promise<Array<{ chave: string; descricao: string; unidade: string; detalhe?: string }>>;
  calcularTubo: (
    t: z.infer<typeof TuboSchema> & { aplicacao: "ÁGUA" | "ESGOTO" },
  ) => Promise<{ erro?: string; descricao?: string; preco?: number }>;
}

export interface Anexo {
  tipo: "application/pdf" | "image/png" | "image/jpeg" | "image/webp";
  base64: string;
}

export interface ResultadoLeitura {
  itens: ItemProposto[];
  /** Chaves que a busca realmente devolveu (para conferir que a IA não inventou nada). */
  chavesValidas: Set<string>;
  uso: { entrada: number; saida: number; modelo: string };
}

/** Roda o agente. Lança erro amigável se a chave da API não estiver configurada ou a API recusar. */
export async function lerPedido(
  texto: string,
  anexo: Anexo | null,
  f: FerramentasOrcamento,
  cfg: { modelo: ModeloIa; esforco: EsforcoIa } = { modelo: MODELO_PADRAO, esforco: ESFORCO_PADRAO },
): Promise<ResultadoLeitura> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("A IA ainda não está configurada: falta a chave ANTHROPIC_API_KEY nas variáveis da Vercel.");
  }
  const client = new Anthropic({ maxRetries: 2 });
  const chavesValidas = new Set<string>();
  let proposta: ItemProposto[] | null = null;

  const buscar = betaZodTool({
    name: "buscar_itens",
    description:
      "Busca itens que podem entrar no orçamento: tabelas de preço vigentes (PAM, Angolini) e produtos do estoque. " +
      "Use termos curtos no padrão das tabelas (código + DN). Devolve até 25 opções com a chave a usar em propor_itens.",
    inputSchema: z.object({ termo: z.string().min(2).describe("Ex.: 'C90JGS 200', 'LCRJM 150', 'ANEL ABF DN 100'") }),
    run: async ({ termo }) => {
      const r = (await f.buscarItens(termo)).slice(0, 25);
      r.forEach((o) => chavesValidas.add(o.chave));
      if (!r.length) return `Nada encontrado para "${termo}". Tente outra grafia ou só o código.`;
      return JSON.stringify(r.map((o) => ({ chave: o.chave, descricao: o.descricao, unidade: o.unidade, origem: o.detalhe })));
    },
  });

  const tubo = betaZodTool({
    name: "calcular_tubo_fabricado",
    description:
      "Calcula um tubo de ferro fundido fabricado sob medida (flange-flange, flange-ponta, flange-bolsa, ponta-ponta, ponta-bolsa) " +
      "com os preços PAM vigentes. Devolve a descrição padrão (ex.: 'TUBO TFP.10 200 2300') ou o erro.",
    inputSchema: TuboSchema.extend({ aplicacao: Aplicacao }),
    run: async (t) => {
      const r = await f.calcularTubo(t);
      return r.erro ? `Erro: ${r.erro}` : JSON.stringify({ descricao: r.descricao });
    },
  });

  const propor = betaZodTool({
    name: "propor_itens",
    description: "Entrega o rascunho final do orçamento (todos os itens, na ordem do pedido). Chame uma única vez, no fim.",
    inputSchema: z.object({ itens: z.array(ItemPropostoSchema).min(1) }),
    run: async ({ itens }) => {
      proposta = itens;
      return "Recebido. Responda só 'pronto'.";
    },
  });

  const conteudo: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (anexo) {
    conteudo.push(
      anexo.tipo === "application/pdf"
        ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: anexo.base64 } }
        : { type: "image", source: { type: "base64", media_type: anexo.tipo, data: anexo.base64 } },
    );
  }
  conteudo.push({ type: "text", text: `Pedido do cliente:\n\n${texto.trim() || "(veja o arquivo anexo)"}` });

  // Opus/Sonnet: se a IA recusar, a API tenta outro modelo sozinha (fallback). O Haiku 5.5 não tem esse recurso.
  const fallback = MODELOS_IA[cfg.modelo].fallback
    ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
    : {};
  const final = await client.beta.messages.toolRunner({
    model: cfg.modelo,
    // 16 mil é o teto sem streaming (acima disso o SDK exige streaming); sobra para o rascunho de um pedido.
    max_tokens: 16000,
    max_iterations: 60,
    // Histórico completo a cada volta (sem "message thread"): mais simples e previsível.
    thread: false,
    ...fallback,
    output_config: { effort: cfg.esforco },
    system: [{ type: "text", text: SISTEMA, cache_control: { type: "ephemeral" } }],
    tools: [buscar, tubo, propor],
    messages: [{ role: "user", content: conteudo }],
  });

  if (final.stop_reason === "refusal") throw new Error("A IA recusou ler este pedido. Monte o orçamento manualmente.");
  const itens = proposta as ItemProposto[] | null;
  if (!itens) throw new Error("A IA não terminou o rascunho (pedido muito grande?). Tente dividir o pedido em partes.");
  return {
    itens,
    chavesValidas,
    uso: { entrada: final.usage.input_tokens, saida: final.usage.output_tokens, modelo: final.model },
  };
}
