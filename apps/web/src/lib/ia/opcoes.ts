/** Opções da IA do orçamento (usadas no servidor e na tela de configuração). */

/** Modelos que o admin pode escolher (Mais → Inteligência artificial). Padrão: Haiku 5.5 (o mais barato). */
export const MODELOS_IA = {
  "claude-haiku-5-5": { nome: "Claude Haiku 5.5 — mais barato (centavos por pedido)", fallback: false },
  "claude-sonnet-5-5": { nome: "Claude Sonnet 5.5 — intermediário", fallback: true },
  "claude-opus-5-5": { nome: "Claude Opus 5.5 — mais forte e mais caro", fallback: true },
} as const;
export type ModeloIa = keyof typeof MODELOS_IA;
export const MODELO_PADRAO: ModeloIa = "claude-haiku-5-5";

/** Esforço de raciocínio (quanto a IA "pensa" antes de responder). Mais esforço = mais capricho, mais tempo e custo. */
export const ESFORCOS_IA = {
  low: "Baixo — mais rápido",
  medium: "Médio",
  high: "Alto",
  xhigh: "Muito alto",
  max: "Máximo — mais caprichoso",
} as const;
export type EsforcoIa = keyof typeof ESFORCOS_IA;
export const ESFORCO_PADRAO: EsforcoIa = "max";

export function lerConfigIa(modelo: unknown, esforco: unknown): { modelo: ModeloIa; esforco: EsforcoIa } {
  return {
    modelo: typeof modelo === "string" && modelo in MODELOS_IA ? (modelo as ModeloIa) : MODELO_PADRAO,
    esforco: typeof esforco === "string" && esforco in ESFORCOS_IA ? (esforco as EsforcoIa) : ESFORCO_PADRAO,
  };
}
