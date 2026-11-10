import { describe, expect, it } from "vitest";
import {
  adicionalFabricado,
  calcularPrecoItem,
  custoSolda,
  custoTuboConfigurado,
  descricaoTuboFabricado,
  flangeAvulsoPam,
  qtdFlanges,
  tuboBasePam,
  validarComprimento,
} from "../src";

// Valores da aba "TUBOS - PAM" da planilha da MT (DN80 água: tubo 286,116075/m; flange FA 90,8807 + solda 71,592 = 162,4726).
const DN80 = { tuboPorMetro: 286.116075, flangeAvulso: 90.8807 };

describe("tubo fabricado (igual à aba Consulta / TUBOS - PAM)", () => {
  it("solda: 3,14 × DN × 0,285", () => {
    expect(custoSolda(80)).toBe(71.592);
    expect(custoSolda(300)).toBe(268.47);
  });

  it("TFP DN80, 350 mm = 328,2439 (célula M22 da planilha)", () => {
    const r = custoTuboConfigurado({ dn: 80, extremidades: "FLANGE_PONTA", aba: false, pn: 10, comprimentoMm: 350 }, DN80);
    expect(r.flangeComSolda).toBe(162.4727);
    expect(r.custo).toBeCloseTo(328.2439, 3);
    expect(r).toMatchObject({ qtdFlanges: 1, adicional: 50 });
  });

  it("TFL DN80 1.000 mm: 2 flanges, sem adicional", () => {
    const r = custoTuboConfigurado({ dn: 80, extremidades: "FLANGE_FLANGE", aba: false, pn: 10, comprimentoMm: 1000 }, DN80);
    expect(r.custo).toBeCloseTo((286.116075 + 2 * 162.4727) * 1.05, 3);
    // Preço: × 1,6 para cima
    expect(calcularPrecoItem({ custoComIpi: r.custo, multiplicador: 1.6, aliquotaIpi: 0.0325 }).precoComIpi).toBe(Math.ceil(r.custo * 1.6));
  });

  it("quantidade de flanges e adicional por modelo", () => {
    expect(qtdFlanges({ extremidades: "FLANGE_FLANGE", aba: true })).toBe(3);
    expect(qtdFlanges({ extremidades: "PONTA_BOLSA", aba: true })).toBe(1);
    expect(qtdFlanges({ extremidades: "PONTA_PONTA", aba: false })).toBe(0);
    expect(adicionalFabricado({ extremidades: "FLANGE_BOLSA", aba: false })).toBe(100);
    expect(adicionalFabricado({ extremidades: "PONTA_BOLSA", aba: true })).toBe(100);
    expect(adicionalFabricado({ extremidades: "PONTA_PONTA", aba: true })).toBe(50);
    expect(adicionalFabricado({ extremidades: "FLANGE_PONTA", aba: true })).toBe(0);
  });

  it("ponta-ponta sem aba não precisa de flange", () => {
    const r = custoTuboConfigurado({ dn: 300, extremidades: "PONTA_PONTA", aba: false, pn: 10, comprimentoMm: 2000 }, { tuboPorMetro: 709.947, flangeAvulso: null });
    expect(r.custo).toBeCloseTo(709.947 * 2 * 1.05, 3);
  });

  it("comprimento: 150 a 6.000 mm (DN700 até 7.000)", () => {
    expect(validarComprimento(300, 149)).not.toBeNull();
    expect(validarComprimento(300, 6001)).not.toBeNull();
    expect(validarComprimento(700, 7000)).toBeNull();
    expect(validarComprimento(300, 500.5)).not.toBeNull();
  });

  it("descrição no padrão da PAM", () => {
    expect(descricaoTuboFabricado({ dn: 600, extremidades: "FLANGE_FLANGE", aba: false, pn: 10, comprimentoMm: 500 })).toBe("TUBO TFL.10 600 500");
    expect(descricaoTuboFabricado({ dn: 300, extremidades: "FLANGE_PONTA", aba: true, pn: 16, comprimentoMm: 1000 })).toBe("TUBO TFPAV.16 300 1000");
    expect(descricaoTuboFabricado({ dn: 100, extremidades: "FLANGE_BOLSA", aba: false, pn: 16, comprimentoMm: 800 })).toBe("TUBO TFJGS.10/16 100 800");
    expect(descricaoTuboFabricado({ dn: 200, extremidades: "PONTA_PONTA", aba: false, pn: 10, comprimentoMm: 2000 })).toBe("TUBO TCL 200 2000");
  });

  it("itens da PAM usados no cálculo", () => {
    expect(tuboBasePam(300, "ÁGUA")).toBe("TUBO TK9JGSAZ 300 6000");
    expect(tuboBasePam(700, "ESGOTO")).toBe("TUBO TUBINTK9 700 7000");
    expect(flangeAvulsoPam(80, 16)[0]).toBe("FLANGE-AVULSO FA.10/16/25/40_SP 80");
    expect(flangeAvulsoPam(300, 16)).toEqual(["FLANGE-AVULSO FA.16_SP 300"]);
  });
});
