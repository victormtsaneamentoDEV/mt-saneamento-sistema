import { describe, expect, it } from "vitest";
import { calcularPrecoItem, custoTuboAngolini, custoTuboAngoliniComIpi, descricaoTuboAngolini, IPI_TUBO_ANGOLINI, MULTIPLICADOR_TUBO_ANGOLINI, TUBOS_ANGOLINI_PADRAO } from "../src";

// Valores conferidos com os orçamentos reais de 12/11/2026 (Aqua Pernambuco DN 800 e DN 900).
describe("tubo Angolini por metro (acima de DN 700)", () => {
  const venda = (c: number) => calcularPrecoItem({ custoComIpi: c, multiplicador: MULTIPLICADOR_TUBO_ANGOLINI, aliquotaIpi: 0 }).precoComIpi;
  it("DN 800 FF L = 1,40 m: custo 18.238,51 → venda R$ 29.182", () => {
    const c = custoTuboAngolini("FLANGE_FLANGE", 1400, TUBOS_ANGOLINI_PADRAO[800]!);
    expect(c).toBe(18238.5118);
    expect(venda(c)).toBe(29182);
  });
  it("DN 900 FF L = 1,00 m: custo 28.654,33 → venda R$ 45.847", () => {
    const c = custoTuboAngolini("FLANGE_FLANGE", 1000, TUBOS_ANGOLINI_PADRAO[900]!);
    expect(c).toBe(28654.3267);
    expect(venda(c)).toBe(45847);
  });
  it("DN 900 flange e ponta L = 1,00 m: custo 18.115,55 → venda R$ 28.985", () => {
    const c = custoTuboAngolini("FLANGE_PONTA", 1000, TUBOS_ANGOLINI_PADRAO[900]!);
    expect(c).toBe(18115.5491);
    expect(venda(c)).toBe(28985);
  });
  it("descrição", () => {
    expect(descricaoTuboAngolini("FLANGE_FLANGE", 900, 1200)).toBe("TUBO FD K9 FF PN10 DN 900 L=1,20 M");
    expect(descricaoTuboAngolini("FLANGE_PONTA", 800, 500)).toBe("TUBO FD K9 FLANGE E PONTA PN10 DN 800 L=0,50 M");
  });
});

// Victor, 10/12/2026: o orçamento usa a coluna I "PREÇO (R$) C/IPI" (= coluna E × 1,0325), com IPI 3,25%.
describe("tubo Angolini com IPI (coluna I)", () => {
  const venda = (c: number) => calcularPrecoItem({ custoComIpi: c, multiplicador: MULTIPLICADOR_TUBO_ANGOLINI, aliquotaIpi: IPI_TUBO_ANGOLINI });
  it("DN 1000 PF L = 1,50 m: coluna E 24.773,69 → coluna I 25.578,83", () => {
    expect(custoTuboAngolini("FLANGE_PONTA", 1500, TUBOS_ANGOLINI_PADRAO[1000]!)).toBe(24773.6866);
    expect(custoTuboAngoliniComIpi("FLANGE_PONTA", 1500, TUBOS_ANGOLINI_PADRAO[1000]!)).toBe(25578.8314);
  });
  it("DN 900 FF L = 1,00 m: custo c/ IPI 29.585,59 → venda R$ 47.337", () => {
    const c = custoTuboAngoliniComIpi("FLANGE_FLANGE", 1000, TUBOS_ANGOLINI_PADRAO[900]!);
    expect(c).toBe(29585.5923);
    expect(venda(c).precoComIpi).toBe(47337);
  });
});
