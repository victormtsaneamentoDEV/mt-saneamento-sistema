import { describe, expect, it } from "vitest";
import {
  calcularPrecoItem,
  formatarMultiplicador,
  DESCONTO_MAXIMO,
  MULTIPLICADOR_FABRICADO,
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

describe("multiplicador ÷ 0,60 = 1,66666667 sai exato (proposta RIO+)", () => {
  it.each(RIO_MAIS)("%s", (_d, custo, esperado) => {
    expect(calcularPrecoItem({ custoComIpi: custo, multiplicador: 1.66666667, aliquotaIpi: 0.0325 }).precoComIpi).toBe(esperado);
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
    expect(formatarMultiplicador(1.66666667)).toBe("1,6667");
    expect(formatarMultiplicador(MULTIPLICADOR_PADRAO)).toBe("1,5");
    expect(formatarMultiplicador(2)).toBe("2");
  });
});

/** Proposta URBAN (09/11/2026, Marco): regra padrão definida pelo Victor em 11/11/2026. */
describe("regra padrão: × 1,5 e tubo fabricado × 1,4 (proposta URBAN)", () => {
  const preco = (custo: number, m: number, ipi = 0.0325) => calcularPrecoItem({ custoComIpi: custo, multiplicador: m, aliquotaIpi: ipi });
  it("CURVA C22FF.10/16 150: 404,3373 × 1,5 → R$ 607 (587,89 + 19,11)", () => {
    expect(preco(404.3373, MULTIPLICADOR_PADRAO)).toMatchObject({ precoComIpi: 607, precoSemIpi: 587.89, ipiUnitario: 19.11 });
  });
  it("TUBO TFL.10/16 150 5800 (fabricado): 2.862,2652 × 1,4 → R$ 4.008 (3.881,84 + 126,16)", () => {
    expect(preco(2862.2652, MULTIPLICADOR_FABRICADO)).toMatchObject({ precoComIpi: 4008, precoSemIpi: 3881.84, ipiUnitario: 126.16 });
  });
  it("PARAFUSO 20/90: 12,66 × 1,5 → R$ 19 (17,84 + 1,16 com IPI 6,5%)", () => {
    expect(preco(12.66, MULTIPLICADOR_PADRAO, 0.065)).toMatchObject({ precoComIpi: 19, precoSemIpi: 17.84, ipiUnitario: 1.16 });
  });
  it("ANEL ABF 150: 4,10 × 2 → R$ 9", () => {
    expect(preco(4.1, 2).precoComIpi).toBe(9);
  });
});

describe("desconto por item (máximo 5%)", () => {
  const preco = (custo: number, m: number, desconto: number) =>
    calcularPrecoItem({ custoComIpi: custo, multiplicador: m, aliquotaIpi: 0.0325, desconto }).precoComIpi;
  it("curva 404,3373 × 1,5: sem desconto 607; 1% → 601; 5% → 577", () => {
    expect(preco(404.3373, 1.5, 0)).toBe(607);
    expect(preco(404.3373, 1.5, 0.01)).toBe(601); // 606,51 × 0,99 = 600,44 → 601
    expect(preco(404.3373, 1.5, 0.05)).toBe(577); // 576,18 → 577
  });
  it("não aceita mais de 5%", () => {
    expect(DESCONTO_MAXIMO).toBe(0.05);
    expect(() => preco(100, 1.5, 0.06)).toThrow(/5%/);
  });
  it("parafuso × 1,6 arredondado para cima (Victor, 12/11/2026): 7 → 12; 13 → 21; 12,66 → 21", () => {
    expect(preco(7, 1.6, 0)).toBe(12);
    expect(preco(13, 1.6, 0)).toBe(21);
    expect(preco(12.66, 1.6, 0)).toBe(21);
  });
});
