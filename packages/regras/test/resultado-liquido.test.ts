import { describe, expect, it } from "vitest";
import { calcularPrecoItem, calcularResultadoLiquido, CONFIG_RESULTADO_PADRAO as CP, difalPara, icmsDoItem, ipiDoItem, lerConfigResultado } from "../src";
// Testes da conta de 25/11 (sem IRPJ/CSLL); o IRPJ/CSLL tem testes próprios.
const C = { ...CP, irpj_csll: 0, icms: 0.12, reducao_icms: 0.75, reducao_icms_sem_ipi: 0.83, reducao_icms_interestadual: 0.75 };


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

describe("preço pela lei (indústria no lucro presumido, 25/11/2026)", () => {
  // Igual ao banco (orçamento 459): curva de custo 373,8683 com IPI 3,25%, entrega em MT, CIF, comissão 2%.
  it("curva custo 373,87 → R$ 620 e o lucro fica em 10% da nota", () => {
    const r = calcularResultadoLiquido(
      [{ descricao: "CURVA 45 JGS DN 200", quantidade: 1, custoComIpi: 373.8683, precoComIpi: 620, aliquotaIpi: 0.0325 }],
      { cif: true, difal: 0, comissao: 0.02, uf: "MT" },
      C,
    );
    expect(r.custo).toBe(362.1); // sem o IPI da compra (crédito)
    expect(r.descontos.find((d) => d.rotulo === "IPI destacado na nota")!.valor).toBe(19.52);
    expect(r.descontos.find((d) => d.rotulo === "ICMS")!.valor).toBe(18.6); // 3% × valor com IPI (consumidor final)
    expect(r.percentual).toBeGreaterThanOrEqual(0.1);
    expect(r.percentual).toBeLessThan(0.1005);
  });
  it("contribuinte: ICMS sobre o valor sem IPI", () => {
    const r = calcularResultadoLiquido(
      [{ descricao: "CURVA", quantidade: 1, custoComIpi: 373.8683, precoComIpi: 619, aliquotaIpi: 0.0325 }],
      { cif: true, difal: 0, comissao: 0.02, uf: "MT", contribuinte: true },
      C,
    );
    expect(r.descontos.find((d) => d.rotulo === "ICMS")!.valor).toBe(17.99);
    expect(r.percentual).toBeGreaterThanOrEqual(0.1);
  });
  it("FOB não tem frete; DIFAL entra como desconto", () => {
    const r = calcularResultadoLiquido([{ descricao: "VALVULA", quantidade: 2, custoComIpi: 300, precoComIpi: 500, aliquotaIpi: 0 }], { cif: false, difal: 0.085, uf: "PE" }, C);
    expect(r.descontos.find((d) => d.rotulo === "Frete")!.valor).toBe(0);
    expect(r.descontos.find((d) => d.rotulo === "DIFAL")!.valor).toBe(85);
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
  it("prejuízo e abaixo da meta", () => {
    expect(calcularResultadoLiquido([{ descricao: "X", quantidade: 1, custoComIpi: 990, precoComIpi: 1000 }], { cif: true, difal: 0 }, C).situacao).toBe("prejuizo");
    expect(calcularResultadoLiquido([{ descricao: "X", quantidade: 1, custoComIpi: 650, precoComIpi: 1000 }], { cif: true, difal: 0 }, C).situacao).toBe("abaixo");
  });
  it("config salva incompleta usa o padrão", () => {
    expect(lerConfigResultado({ frete_cif: 0.08, pis: "x" })).toEqual({ ...CP, frete_cif: 0.08 });
  });
});

import { composicaoItem } from "../src";
describe("composição do preço de um item", () => {
  it("custo + impostos + frete + despesas + comissão + lucro = preço", () => {
    const c = composicaoItem({ descricao: "CURVA", custoComIpi: 373.8683, precoComIpi: 620, aliquotaIpi: 0.0325 }, { cif: true, difal: 0, comissao: 0.02, uf: "MT" }, C);
    expect(c.custo + c.impostos + c.frete + c.despesas + c.comissao + c.lucro).toBeCloseTo(620, 1);
    expect(c.percentual).toBeGreaterThanOrEqual(0.1);
  });
});

describe("cliente contribuinte de ICMS: o ICMS continua (a MT recolhe)", () => {
  it("contribuinte paga ICMS (sobre o valor sem IPI); consumidor final sobre o valor com IPI", () => {
    const itens = [{ descricao: "CURVA", quantidade: 1, custoComIpi: 500, precoComIpi: 1032.5, aliquotaIpi: 0.0325 }];
    const icms = (contribuinte: boolean | null) =>
      calcularResultadoLiquido(itens, { cif: true, difal: 0, contribuinte, uf: "MT" }, C).descontos.find((d) => d.rotulo === "ICMS")!.valor;
    expect(icms(true)).toBe(30);
    expect(icms(false)).toBe(30.98);
    expect(icms(null)).toBe(30.98);
  });
});

describe("ICMS por item (Victor, 25/11/2026)", () => {
  it("em MT: com IPI 12% − 75% = 3%; sem IPI 17% − 83% = 2,89%; fora de MT: 12% − 75% = 3%", () => {
    expect(icmsDoItem("CURVA-FLS C45FF.10 600", C)).toBeCloseTo(0.03, 6);
    expect(icmsDoItem("PARAFUSO SEXTAVADO 20/90", C)).toBeCloseTo(0.03, 6);
    expect(icmsDoItem("VÁLVULA GAVETA EURO 23 DN 150", C)).toBeCloseTo(0.0289, 6);
    expect(icmsDoItem("ANEL ABF DN 100", C)).toBeCloseTo(0.0289, 6);
    expect(icmsDoItem("CURVA", C, "MT")).toBeCloseTo(0.03, 6);
    expect(icmsDoItem("CURVA", C, "SP")).toBeCloseTo(0.03, 6);
    expect(icmsDoItem("VALVULA", C, "PE")).toBeCloseTo(0.03, 6);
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
    expect(r.descontos.find((d) => d.rotulo === "ICMS")!.valor).toBe(30 + 28.9);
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


import { repartirSobra } from "../src";
describe("desconto sai de frete, despesas e lucro (Victor, 25/11/2026)", () => {
  const cheio = { frete: 100, despesas: 100, lucro: 100 };
  it("sobra cheia: frete e despesas cheios, o resto é lucro", () => {
    expect(repartirSobra(350, cheio)).toEqual({ frete: 100, despesas: 100, lucro: 150, fator: 1 });
  });
  it("sobra menor: os três encolhem igual", () => {
    expect(repartirSobra(150, cheio)).toEqual({ frete: 50, despesas: 50, lucro: 50, fator: 0.5 });
  });
  it("sobra negativa: frete e despesas zeram, lucro negativo", () => {
    expect(repartirSobra(-20, cheio)).toEqual({ frete: 0, despesas: 0, lucro: -20, fator: 0 });
  });
  it("curva de R$ 620 baixada para R$ 580: frete, despesas e lucro caem na mesma proporção", () => {
    const r = calcularResultadoLiquido([{ descricao: "CURVA", quantidade: 1, custoComIpi: 373.8683, precoComIpi: 580, aliquotaIpi: 0.0325 }], { cif: true, difal: 0, comissao: 0.02, uf: "MT" }, C);
    const frete = r.descontos.find((d) => d.rotulo === "Frete")!;
    const desp = r.descontos.find((d) => d.rotulo === "Despesas da empresa")!;
    expect(frete.valor).toBeCloseTo(desp.valor, 1);
    expect(frete.valor / 580).toBeCloseTo(r.percentual, 2);
    expect(r.percentual).toBeLessThan(0.1);
    expect(r.percentual).toBeGreaterThan(0.07);
    expect(frete.detalhe).toContain("(desconto)");
  });
  it("no preço cheio nada é reduzido", () => {
    const r = calcularResultadoLiquido([{ descricao: "CURVA", quantidade: 1, custoComIpi: 373.8683, precoComIpi: 620, aliquotaIpi: 0.0325 }], { cif: true, difal: 0, comissao: 0.02, uf: "MT" }, C);
    expect(r.descontos.find((d) => d.rotulo === "Frete")!.detalhe).not.toContain("desconto");
  });
});

describe("IRPJ + CSLL do lucro presumido (DARFs, 27/11/2026)", () => {
  it("entra como linha e o lucro de 10% fica depois do IR", () => {
    const r = calcularResultadoLiquido([{ descricao: "CURVA 45 JGS DN 200", quantidade: 1, custoComIpi: 373.8683, precoComIpi: 654, aliquotaIpi: 0.0325 }], { cif: true, difal: 0, comissao: 0.02, uf: "MT" }, CP);
    expect(r.descontos.find((d) => d.rotulo === "IRPJ + CSLL")!.valor).toBeCloseTo(0.0308 * (654 / 1.0325), 1);
    expect(r.percentual).toBeGreaterThanOrEqual(0.1);
  });
  it("desligado (0) = conta antiga", () => {
    const r = calcularResultadoLiquido([{ descricao: "CURVA", quantidade: 1, custoComIpi: 373.8683, precoComIpi: 620, aliquotaIpi: 0.0325 }], { cif: true, difal: 0, comissao: 0.02, uf: "MT" }, { ...CP, irpj_csll: 0 });
    expect(r.percentual).toBeGreaterThanOrEqual(0.1);
  });
});

describe("ICMS 17% − 85% em MT e 12% − 70% fora (Victor, 27/11/2026)", () => {
  it("todos os itens em MT 2,55%; fora 3,6%", () => {
    expect(icmsDoItem("CURVA C90 JGS DN 200", CP, "MT")).toBeCloseTo(0.0255, 6);
    expect(icmsDoItem("VALVULA EURO 23 DN 100", CP, "MT")).toBeCloseTo(0.0255, 6);
    expect(icmsDoItem("CURVA", CP, "SP")).toBeCloseTo(0.036, 6);
  });
  it("imposto tirado do orçamento some da conta", () => {
    const itens = [{ descricao: "CURVA", quantidade: 1, custoComIpi: 500, precoComIpi: 1000, aliquotaIpi: 0.0325 }];
    const r = calcularResultadoLiquido(itens, { cif: true, difal: 0, uf: "MT", removidos: ["ICMS", "IRPJ_CSLL"] }, CP);
    expect(r.descontos.find((d) => d.rotulo === "ICMS")!.valor).toBe(0);
    expect(r.descontos.find((d) => d.rotulo === "IRPJ + CSLL")!.valor).toBe(0);
    expect(r.descontos.find((d) => d.rotulo === "PIS")!.valor).toBeGreaterThan(0);
  });
});
