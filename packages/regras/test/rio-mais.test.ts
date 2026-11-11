import { describe, expect, it } from "vitest";
import {
  calcularPrecoItem,
  formatarMultiplicador,
  MULTIPLICADOR_PADRAO,
  normalizarMultiplicador,
} from "../src";

/**
 * Proposta RIO+ (15/10/2026) refeita pelo Victor em 11/11/2026: os 9 itens = tabela PAM CIF 09/2026 ÷ 0,60,
 * arredondado para cima. Custo com IPI da tabela → preço com IPI da proposta.
 */
const RIO_MAIS: [string, number, number][] = [
  ["CURVA-BOL C11JGS 150", 334.9637, 559],
  ["LUVA-DE-CORRER LCRJM 150 266", 608.5452, 1015],
  ["TPÃO TAMPÃO_TD5 100", 127.4166, 213],
  ["TÊ-BOL-FL TJGSF.10/16/25 150 50", 510.1066, 851],
  ["RSGV R23FC_GTW_R08.10/16 50", 310.41, 518],
  ["CURVA-BOL C22JGS_EPDM 80", 186.3972, 311],
  ["LUVA LJGS_NG 150 348", 307.6024, 513],
  ["RSGV R23FC_GTW_R08.10/16 80", 432.0, 720],
];

describe("regra padrão: custo ÷ 0,60 (proposta RIO+)", () => {
  it.each(RIO_MAIS)("%s", (_d, custo, esperado) => {
    expect(calcularPrecoItem({ custoComIpi: custo, multiplicador: MULTIPLICADOR_PADRAO, aliquotaIpi: 0.0325 }).precoComIpi).toBe(esperado);
  });

  it("1,6667 digitado vira ÷ 0,60 exato (432 → 720, não 721)", () => {
    const m = normalizarMultiplicador(1.6667);
    expect(m).toBe(1.66666667);
    expect(calcularPrecoItem({ custoComIpi: 432, multiplicador: m, aliquotaIpi: 0 }).precoComIpi).toBe(720);
  });

  it("não mexe em multiplicadores comuns", () => {
    expect(normalizarMultiplicador(1.6)).toBe(1.6);
    expect(normalizarMultiplicador(2)).toBe(2);
    expect(normalizarMultiplicador(1.45)).toBe(1.45);
  });

  it("mostra com 4 casas", () => {
    expect(formatarMultiplicador(MULTIPLICADOR_PADRAO)).toBe("1,6667");
    expect(formatarMultiplicador(2)).toBe("2");
  });
});
