import { describe, expect, it } from "vitest";
import { calcularPrecoItem, custoTuboAngolini, descricaoTuboAngolini, MULTIPLICADOR_TUBO_ANGOLINI, TUBOS_ANGOLINI_PADRAO } from "../src";

// Valores conferidos com os orçamentos reais de 12/11/2026 (Aqua Pernambuco DN 800 e DN 900).
describe("tubo Angolini por metro (acima de DN 700)", () => {
  const venda = (c: number) => calcularPrecoItem({ custoComIpi: c, multiplicador: MULTIPLICADOR_TUBO_ANGOLINI, aliquotaIpi: 0 }).precoComIpi;
  it("DN 800 FF L = 1,40 m: custo 18.238,51 → venda R$ 21.887", () => {
    const c = custoTuboAngolini("FLANGE_FLANGE", 1400, TUBOS_ANGOLINI_PADRAO[800]!);
    expect(c).toBe(18238.5118);
    expect(venda(c)).toBe(21887);
  });
  it("DN 900 FF L = 1,00 m: custo 28.654,33 → venda R$ 34.386", () => {
    const c = custoTuboAngolini("FLANGE_FLANGE", 1000, TUBOS_ANGOLINI_PADRAO[900]!);
    expect(c).toBe(28654.3267);
    expect(venda(c)).toBe(34386);
  });
  it("DN 900 flange e ponta L = 1,00 m: custo 18.115,55 → venda R$ 21.739", () => {
    const c = custoTuboAngolini("FLANGE_PONTA", 1000, TUBOS_ANGOLINI_PADRAO[900]!);
    expect(c).toBe(18115.5491);
    expect(venda(c)).toBe(21739);
  });
  it("descrição", () => {
    expect(descricaoTuboAngolini("FLANGE_FLANGE", 900, 1200)).toBe("TUBO FD K9 FF PN10 DN 900 L=1,20 M");
    expect(descricaoTuboAngolini("FLANGE_PONTA", 800, 500)).toBe("TUBO FD K9 FLANGE E PONTA PN10 DN 800 L=0,50 M");
  });
});
