import { describe, expect, it } from "vitest";
import { calcularPrecoItem, calcularResultadoLiquido, CONFIG_RESULTADO_PADRAO as C, difalPara, icmsDoItem, ipiDoItem, lerConfigResultado } from "../src";

// Regra antiga (até 24/11/2026): ICMS 12% − 75% = 3% para todos os itens. Os casos conferidos à mão usam ela.
const ANTIGO = { ...C, icms: 0.12, icms_sem_ipi: 0.12, reducao_icms_sem_ipi: 0.75 };

const UF = { PE: 0.205, MT: 0.17, SP: 0.18, ES: 0.17 };

describe("DIFAL", () => {
  it("não contribuinte fora de MT: interna − 12%", () => {
    expect(difalPara(false, "PE", UF, 0.12)).toBe(0.085);
    expect(difalPara(false, "sp", UF, 0.12)).toBe(0.06);
  });
  it("contribuinte, não informado ou venda em MT: zero", () => {
    expect(difalPara(true, "PE", UF, 0.12)).toBe(0);
    expect(difalPara(null, "PE", UF, 0.12)).toBe(0);
    expect(difalPara(false, "MT", UF, 0.12)).toBe(0);
    expect(difalPara(false, null, UF, 0.12)).toBe(0);
  });
  it("preço por dentro: igual ao banco (R$ 12.712 com DIFAL 8,5% → R$ 13.893)", () => {
    expect(calcularPrecoItem({ custoComIpi: 8474.235, multiplicador: 1.5, aliquotaIpi: 0, encargos: 0.085 }).precoComIpi).toBe(13893);
    expect(calcularPrecoItem({ custoComIpi: 8474.235, multiplicador: 1.5, aliquotaIpi: 0 }).precoComIpi).toBe(12712);
  });
});

describe("encargos somados no preço", () => {
  it("por dentro: depois de pagar os 29,9% sobra exatamente custo × multiplicador", () => {
    // curva 45° DN 600 da MCM: 6.780 × 1,5 = 10.170 → ÷ (1 − 0,299) = 14.507,85 → R$ 14.508 (igual ao banco)
    const p = calcularPrecoItem({ custoComIpi: 6780, multiplicador: 1.5, aliquotaIpi: 0.0325, encargos: 0.299 }).precoComIpi;
    expect(p).toBe(14508);
    const r = calcularResultadoLiquido([{ descricao: "CURVA-FLS C45FF.10 600", quantidade: 1, custoComIpi: 6780, precoComIpi: p }], { cif: true, difal: 0 }, ANTIGO);
    expect(r.lucro).toBeCloseTo(6780 * 0.5, -1); // lucro = margem do multiplicador (± arredondamento)
  });
});

describe("lucro de 10% da nota com tudo somado no preço", () => {
  it("encargos 41,9% (CIF, com IPI, comissão 2%): sobra 10% da nota", () => {
    const enc = 0.0065 + 0.03 + 0.03 + 0.0325 + 0.1 + 0.1 + 0.1 + 0.02;
    const p = calcularPrecoItem({ custoComIpi: 6780, multiplicador: 1, aliquotaIpi: 0.0325, encargos: enc }).precoComIpi;
    expect(p).toBe(11670); // igual ao banco (proposta MCM)
    const r = calcularResultadoLiquido([{ descricao: "CURVA", quantidade: 1, custoComIpi: 6780, precoComIpi: p }], { cif: true, difal: 0, comissao: 0.02 }, ANTIGO);
    expect(r.percentual).toBeGreaterThanOrEqual(0.1);
    expect(r.percentual).toBeLessThan(0.1001);
    expect(r.descontos.find((d) => d.rotulo === "Comissão do vendedor")!.valor).toBe(233.4);
  });
});

describe("IPI do item (custo da MT)", () => {
  it("conexão e tubo 3,25%; parafuso 6,5%; válvula, tampão, anel e galvanizado sem IPI", () => {
    expect(ipiDoItem("CURVA-FLS C45FF.10 900", C)).toBe(0.0325);
    expect(ipiDoItem("PARAFUSO SEXTAVADO AÇO GALVANIZADO A FOGO 20/90", C)).toBe(0.065);
    expect(ipiDoItem("VÁLVULA GAVETA EURO 23 DN 150", C)).toBe(0);
    expect(ipiDoItem("TAMPÃO PAMREX 800", C)).toBe(0);
    expect(ipiDoItem("ANEL ABF DN 100", C)).toBe(0);
    expect(ipiDoItem("ANEL DE JUNTA MECANICA DN 50", C)).toBe(0);
    expect(ipiDoItem("UNIÃO GALVANIZADA 1\"", C)).toBe(0);
  });
});

describe("resultado líquido", () => {
  it("proposta MCM (CIF, contribuinte): lucro conferido à mão", () => {
    // nota 1.000: 3,25% IPI; PIS 6,50 + COFINS 30 + ICMS 30 + IPI 32,50 + frete 100 + despesas 100 = 299
    const r = calcularResultadoLiquido([{ descricao: "CURVA", quantidade: 1, custoComIpi: 600, precoComIpi: 1000 }], { cif: true, difal: 0 }, ANTIGO);
    expect(r.descontos.map((d) => d.valor)).toEqual([6.5, 30, 30, 32.5, 100, 100]);
    expect(r.lucro).toBe(101);
    expect(r.situacao).toBe("ok");
  });
  it("FOB não tem frete; DIFAL entra como desconto (já está no preço)", () => {
    const r = calcularResultadoLiquido([{ descricao: "VALVULA", quantidade: 2, custoComIpi: 300, precoComIpi: 500 }], { cif: false, difal: 0.085 }, ANTIGO);
    // nota 1.000; PIS 6,50 COFINS 30 ICMS 30 IPI 0 frete 0 despesas 100 DIFAL 85 → 1000 − 600 − 251,5
    expect(r.lucro).toBe(148.5);
    expect(r.descontos.find((d) => d.rotulo === "Frete")!.valor).toBe(0);
  });
  it("prejuízo e abaixo da meta", () => {
    expect(calcularResultadoLiquido([{ descricao: "X", quantidade: 1, custoComIpi: 900, precoComIpi: 1000 }], { cif: true, difal: 0 }, ANTIGO).situacao).toBe("prejuizo");
    expect(calcularResultadoLiquido([{ descricao: "X", quantidade: 1, custoComIpi: 650, precoComIpi: 1000 }], { cif: true, difal: 0 }, ANTIGO).situacao).toBe("abaixo");
  });
  it("config salva incompleta usa o padrão", () => {
    expect(lerConfigResultado({ frete_cif: 0.08, pis: "x" })).toEqual({ ...C, frete_cif: 0.08 });
  });
});

import { composicaoItem } from "../src";
describe("composição do preço de um item", () => {
  it("curva da MCM: 6.780 + impostos + frete + despesas + comissão + lucro = 11.670", () => {
    const c = composicaoItem({ descricao: "CURVA-FLS C45FF.10 600", custoComIpi: 6780, precoComIpi: 11670 }, { cif: true, difal: 0, comissao: 0.02 }, ANTIGO);
    expect(c).toMatchObject({ impostos: 1155.33, frete: 1167, despesas: 1167, comissao: 233.4, difal: 0, lucro: 1167.27 });
    expect(c.custo + c.impostos + c.frete + c.despesas + c.comissao + c.lucro).toBeCloseTo(11670, 2);
  });
});

describe("cliente contribuinte de ICMS: sem ICMS", () => {
  it("encargos 38,9% (sem os 3% de ICMS) e lucro continua 10%", () => {
    const enc = 0.0065 + 0.03 + 0.0325 + 0.1 + 0.1 + 0.1 + 0.02;
    const p = calcularPrecoItem({ custoComIpi: 6780, multiplicador: 1, aliquotaIpi: 0.0325, encargos: enc }).precoComIpi;
    expect(p).toBe(11097);
    const r = calcularResultadoLiquido([{ descricao: "CURVA", quantidade: 1, custoComIpi: 6780, precoComIpi: p }], { cif: true, difal: 0, comissao: 0.02, contribuinte: true }, ANTIGO);
    expect(r.descontos.find((d) => d.rotulo === "ICMS")!.valor).toBe(0);
    expect(r.percentual).toBeGreaterThanOrEqual(0.1);
    expect(r.percentual).toBeLessThan(0.1001);
    const k = composicaoItem({ descricao: "CURVA", custoComIpi: 6780, precoComIpi: p }, { cif: true, difal: 0, comissao: 0.02, contribuinte: true }, ANTIGO);
    expect(k.percentual).toBeGreaterThanOrEqual(0.1);
  });
});

describe("ICMS por item (Victor, 25/11/2026)", () => {
  it("com IPI 13% − 75% = 3,25%; sem IPI 17% − 83% = 2,89%; contribuinte sem ICMS", () => {
    expect(icmsDoItem("CURVA-FLS C45FF.10 600", C)).toBeCloseTo(0.0325, 6);
    expect(icmsDoItem("PARAFUSO SEXTAVADO 20/90", C)).toBeCloseTo(0.0325, 6);
    expect(icmsDoItem("VÁLVULA GAVETA EURO 23 DN 150", C)).toBeCloseTo(0.0289, 6);
    expect(icmsDoItem("ANEL ABF DN 100", C)).toBeCloseTo(0.0289, 6);
    expect(icmsDoItem("CURVA", C, true)).toBe(0);
  });
  it("resultado soma o ICMS de cada item", () => {
    const r = calcularResultadoLiquido(
      [
        { descricao: "CURVA", quantidade: 1, custoComIpi: 500, precoComIpi: 1000 },
        { descricao: "VALVULA", quantidade: 1, custoComIpi: 500, precoComIpi: 1000 },
      ],
      { cif: true, difal: 0 },
      C,
    );
    expect(r.descontos.find((d) => d.rotulo === "ICMS")!.valor).toBe(32.5 + 28.9);
  });
});

describe("frete e despesas de cada orçamento", () => {
  it("vazio = padrão; 0 remove; outro valor substitui", () => {
    const itens = [{ descricao: "CURVA", quantidade: 1, custoComIpi: 500, precoComIpi: 1000 }];
    const v = (o: object, rot: string) => calcularResultadoLiquido(itens, { cif: true, difal: 0, ...o }, C).descontos.find((d) => d.rotulo === rot)!.valor;
    expect(v({}, "Frete")).toBe(100);
    expect(v({ fretePct: 0 }, "Frete")).toBe(0);
    expect(v({ fretePct: 0.05 }, "Frete")).toBe(50);
    expect(v({ despesasPct: 0 }, "Despesas da empresa")).toBe(0);
    expect(v({ despesasPct: 0.08 }, "Despesas da empresa")).toBe(80);
    expect(calcularResultadoLiquido(itens, { cif: false, difal: 0, fretePct: 0.05 }, C).descontos.find((d) => d.rotulo === "Frete")!.valor).toBe(0);
  });
});

