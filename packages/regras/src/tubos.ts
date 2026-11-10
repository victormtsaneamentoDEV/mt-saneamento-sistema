import { arredondar2 } from "./dinheiro";

/** Acréscimo de fabricação usado na planilha atual: (…) × 1,05. */
export const FATOR_FABRICACAO_PADRAO = 1.05;

export interface EntradaTuboFabricado {
  /** Custo do tubo base por METRO, com IPI (tabela PAM). */
  custoMetro: number;
  /** Comprimento do tubo fabricado em MILÍMETROS. */
  comprimentoMm: number;
  /** Custo unitário do flange, com IPI. */
  custoFlange: number;
  /** Quantidade de flanges do tipo (TFL = 2, TFP = 1, TK9JGS = 0 …). */
  qtdFlange: number;
  /** Adicional fixo em R$ (ex.: TFP = 50, TFJGS = 100). */
  adicional: number;
  fatorFabricacao?: number;
}

/**
 * Custo de um tubo fabricado sob medida (fórmula da aba CAD_TUBOS_FAB):
 *   (CUSTO_M / 1000 × L(mm) + FLANGE × QTD_FLANGE + ADICIONAL) × 1,05
 */
export function custoTuboFabricado(e: EntradaTuboFabricado): number {
  if (!(e.comprimentoMm > 0)) throw new Error("Comprimento do tubo precisa ser maior que zero (em mm).");
  if (e.custoMetro < 0 || e.custoFlange < 0 || e.qtdFlange < 0 || e.adicional < 0) {
    throw new Error("Valores do tubo fabricado não podem ser negativos.");
  }
  const fator = e.fatorFabricacao ?? FATOR_FABRICACAO_PADRAO;
  const bruto = (e.custoMetro / 1000) * e.comprimentoMm + e.custoFlange * e.qtdFlange + e.adicional;
  return arredondar2(bruto * fator);
}

/** As tabelas vêm em R$/m; o controle é em mm. */
export function precoPorMetroParaMm(precoPorMetro: number): number {
  return precoPorMetro / 1000;
}

/** Converte metros para milímetros (sem erro de float para até 3 casas). */
export function metrosParaMm(metros: number): number {
  return Math.round(metros * 1000);
}

/* ------------------------- Tubo fabricado configurável (aba "Consulta" da planilha da MT) ------------------------- */

export const DNS_FABRICADO = [80, 100, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700] as const;
export type Extremidades = "FLANGE_FLANGE" | "FLANGE_PONTA" | "FLANGE_BOLSA" | "PONTA_PONTA" | "PONTA_BOLSA";
export type PN = 10 | 16 | 25;

export const NOME_EXTREMIDADES: Record<Extremidades, string> = {
  FLANGE_FLANGE: "Flange-flange",
  FLANGE_PONTA: "Flange-ponta",
  FLANGE_BOLSA: "Flange-bolsa",
  PONTA_PONTA: "Ponta-ponta",
  PONTA_BOLSA: "Ponta-bolsa",
};

/** Sigla da PAM para cada modelo (com aba de vedação acrescenta "AV"): TFL, TFP, TFJGS, TCL, TK9JGS. */
const SIGLA: Record<Extremidades, string> = {
  FLANGE_FLANGE: "TFL",
  FLANGE_PONTA: "TFP",
  FLANGE_BOLSA: "TFJGS",
  PONTA_PONTA: "TCL",
  PONTA_BOLSA: "TK9JGS",
};

export interface ConfigTuboFabricado {
  dn: number;
  extremidades: Extremidades;
  /** Aba de vedação (puddle flange): +1 flange. */
  aba: boolean;
  /** Classe de pressão dos flanges (não se aplica a ponta-ponta / ponta-bolsa). */
  pn: PN;
  comprimentoMm: number;
}

/** Quantidade de flanges: flange-flange 2; flange-ponta/flange-bolsa 1; ponta 0; +1 se tiver aba. */
export function qtdFlanges(c: Pick<ConfigTuboFabricado, "extremidades" | "aba">): number {
  const base = c.extremidades === "FLANGE_FLANGE" ? 2 : c.extremidades === "FLANGE_PONTA" || c.extremidades === "FLANGE_BOLSA" ? 1 : 0;
  return base + (c.aba ? 1 : 0);
}

/** Adicional do modelo (R$): 100 flange-bolsa ou ponta-bolsa com aba; 50 flange-ponta sem aba ou ponta-ponta com aba. */
export function adicionalFabricado(c: Pick<ConfigTuboFabricado, "extremidades" | "aba">): number {
  if (c.extremidades === "FLANGE_BOLSA" || (c.extremidades === "PONTA_BOLSA" && c.aba)) return 100;
  if ((c.extremidades === "FLANGE_PONTA" && !c.aba) || (c.extremidades === "PONTA_PONTA" && c.aba)) return 50;
  return 0;
}

/** Solda do flange: perímetro (3,14 × DN) × R$ 0,285 por mm. */
export function custoSolda(dn: number): number {
  return Math.round(3.14 * dn * 0.285 * 1e4) / 1e4;
}

export function temPn(e: Extremidades): boolean {
  return e === "FLANGE_FLANGE" || e === "FLANGE_PONTA" || e === "FLANGE_BOLSA";
}

/** Comprimento permitido: 150 a 6.000 mm (DN700: até 7.000 mm), inteiro. */
export function validarComprimento(dn: number, mm: number): string | null {
  const max = dn >= 700 ? 7000 : 6000;
  if (!Number.isInteger(mm) || mm < 150 || mm > max) return `Comprimento de 150 a ${max.toLocaleString("pt-BR")} mm (número inteiro).`;
  return null;
}

/** Descrição no padrão da PAM: "TUBO TFL.10 600 500", "TUBO TFLAV.16 300 1000", "TUBO TCL 200 2000". */
export function descricaoTuboFabricado(c: ConfigTuboFabricado): string {
  const sigla = SIGLA[c.extremidades] + (c.aba ? "AV" : "");
  const pn = temPn(c.extremidades) || c.aba ? `.${c.dn <= 150 ? "10/16" : c.pn}` : "";
  return `TUBO ${sigla}${pn} ${c.dn} ${c.comprimentoMm}`;
}

/** Descrição do flange avulso da PAM usado (DN ≤ 150: referência conjunta PN10/16). */
export function flangeAvulsoPam(dn: number, pn: PN): string[] {
  if (dn <= 150) return [`FLANGE-AVULSO FA.10/16/25/40_SP ${dn}`, `FLANGE-AVULSO FA.10/16_SP ${dn}`];
  return [`FLANGE-AVULSO FA.${pn}_SP ${dn}`];
}

/** Tubo base da PAM (preço por metro): água TK9JGSAZ, esgoto TUBINTK9; barra de 6 m (7 m do DN700 para cima). */
export function tuboBasePam(dn: number, aplicacao: "ÁGUA" | "ESGOTO"): string {
  return `TUBO ${aplicacao === "ESGOTO" ? "TUBINTK9" : "TK9JGSAZ"} ${dn} ${dn >= 700 ? 7000 : 6000}`;
}

export interface CustoFabricado {
  custo: number;
  tubo: number;
  flanges: number;
  qtdFlanges: number;
  flangeComSolda: number;
  adicional: number;
}

/**
 * Custo (com IPI) do tubo fabricado:
 *   (tubo R$/m × L/1000 + (flange avulso + solda) × qtd flanges + adicional) × 1,05
 */
export function custoTuboConfigurado(
  c: ConfigTuboFabricado,
  precos: { tuboPorMetro: number; flangeAvulso: number | null },
): CustoFabricado {
  const erro = validarComprimento(c.dn, c.comprimentoMm);
  if (erro) throw new Error(erro);
  const qtd = qtdFlanges(c);
  if (qtd > 0 && precos.flangeAvulso === null) throw new Error("Flange não encontrado na tabela para este DN/PN.");
  const flangeComSolda = qtd > 0 ? Math.round((precos.flangeAvulso! + custoSolda(c.dn)) * 1e4) / 1e4 : 0;
  const tubo = (precos.tuboPorMetro * c.comprimentoMm) / 1000;
  const adicional = adicionalFabricado(c);
  const flanges = flangeComSolda * qtd;
  const custo = Math.round((tubo + flanges + adicional) * FATOR_FABRICACAO_PADRAO * 1e4) / 1e4;
  return { custo, tubo, flanges, qtdFlanges: qtd, flangeComSolda, adicional };
}
