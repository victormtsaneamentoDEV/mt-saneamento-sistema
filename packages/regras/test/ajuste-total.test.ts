import { describe, expect, it } from "vitest";
import { ajustarParaTotal, precoAjuste, totalAtual, type ItemAjuste } from "../src";

// Itens do orçamento 488 (Ceres): custo, multiplicador 1 e encargos do preço pela lei.
const itens: ItemAjuste[] = [
  { id: 1, quantidade: 1, custoComIpi: 551.7061, multiplicador: 1, desconto: 0, encargos: 0.397 },
  { id: 2, quantidade: 1, custoComIpi: 2199.1679, multiplicador: 1, desconto: 0, encargos: 0.397 },
  { id: 3, quantidade: 2, custoComIpi: 297.5252, multiplicador: 1, desconto: 0, encargos: 0.397 },
  { id: 4, quantidade: 186, custoComIpi: 588.3392, multiplicador: 1, desconto: 0.03, encargos: 0.38 },
  { id: 5, quantidade: 1, custoComIpi: 0, multiplicador: 1, desconto: 0, encargos: 0 },
];

describe("ajustar o total do orçamento", () => {
  it("baixa todos os itens na mesma proporção e o total bate exato", () => {
    const atual = totalAtual(itens);
    const alvo = Math.round(atual * 0.92);
    const r = ajustarParaTotal(itens, alvo);
    expect(r.total).toBe(alvo);
    for (const i of itens) expect(precoAjuste(i, r.multiplicadores.get(i.id)!)).toBe(r.precos.get(i.id));
    // Cada item ficou perto de −8% (sobra de poucos reais em um item).
    for (const i of [itens[1]!, itens[3]!]) {
      const antes = precoAjuste(i, i.multiplicador);
      expect(r.precos.get(i.id)! / antes - 1).toBeLessThan(-0.07);
    }
    expect(r.precos.get(5)).toBe(0);
  });
  it("também sobe", () => {
    const alvo = Math.round(totalAtual(itens) * 1.05) + 3;
    expect(ajustarParaTotal(itens, alvo).total).toBe(alvo);
  });
  it("sem item de quantidade inteira a sobra fica de fora (total um pouco abaixo)", () => {
    const so = [{ ...itens[3]!, quantidade: 186.5 }];
    const r = ajustarParaTotal(so, 100000);
    expect(r.total).toBeLessThanOrEqual(100000);
    expect(r.total).toBeGreaterThan(100000 - 187);
  });
});

import { CONFIG_RESULTADO_PADRAO as CP, menorTotalComLucro, previaLucro } from "../src";
// Testes da conta de 25/11 (sem IRPJ/CSLL); o IRPJ/CSLL tem testes próprios.
const C = { ...CP, irpj_csll: 0, icms: 0.12, reducao_icms: 0.75, reducao_icms_sem_ipi: 0.83, reducao_icms_interestadual: 0.75 };
describe("prévia do lucro ao editar o total", () => {
  const curva = [{ id: 1, descricao: "CURVA 45 JGS DN 200", quantidade: 1, custoComIpi: 373.8683, multiplicador: 1, desconto: 0, encargos: 0.3967444125, aliquotaIpi: 0.0325 }];
  const op = { cif: true, difal: 0, comissao: 0.02, uf: "MT" };
  it("no total do sistema o lucro fica na meta; baixando, cai", () => {
    expect(previaLucro(curva, 620, op, C).percentual).toBeGreaterThanOrEqual(0.1);
    expect(previaLucro(curva, 560, op, C).percentual).toBeLessThan(0.09); // frete e despesas também cedem
  });
  it("menor total com lucro de 10% é o preço do sistema; sem prejuízo é menor", () => {
    expect(menorTotalComLucro(curva, 0.1, op, C)).toBe(620);
    const zero = menorTotalComLucro(curva, 0, op, C)!;
    expect(zero).toBeLessThan(620);
    expect(previaLucro(curva, zero, op, C).lucro).toBeGreaterThanOrEqual(0);
    expect(previaLucro(curva, zero - 1, op, C).lucro).toBeLessThan(0);
  });
});

import { multiplicadorParaPreco } from "../src";
describe("editar o valor de um item", () => {
  it("acha o multiplicador que dá exatamente o preço digitado", () => {
    const i = { id: 1, quantidade: 3, custoComIpi: 551.7061, multiplicador: 1, desconto: 0.02, encargos: 0.3967444125 };
    for (const alvo of [759, 900, 551, 1200]) expect(precoAjuste(i, multiplicadorParaPreco(i, alvo)!)).toBe(alvo);
  });
});

describe("junta (valor sem encargos) no preço", () => {
  it("preço = conta da peça + valor da junta", () => {
    const i = { id: 1, quantidade: 1, custoComIpi: 373.8683, multiplicador: 1, desconto: 0, encargos: 0.4, extra: 305.08 };
    expect(precoAjuste(i, 1)).toBe(Math.ceil(373.8683 / 0.6 + 305.08));
    expect(precoAjuste(i, multiplicadorParaPreco(i, 1000)!)).toBe(1000);
  });
});

describe("Editar total com centavos (itens sem arredondar)", () => {
  it("bate o total no centavo", () => {
    const itens = [
      { id: 1, quantidade: 2, custoComIpi: 6104.9953, multiplicador: 0.79803564, desconto: 0.05, encargos: 0.485138295, semArredondar: true },
      { id: 2, quantidade: 1, custoComIpi: 812.33, multiplicador: 1, desconto: 0, encargos: 0.4, semArredondar: true },
    ];
    const r = ajustarParaTotal(itens, 20123.45);
    expect(r.total).toBe(20123.45);
    for (const i of itens) expect(precoAjuste(i, r.multiplicadores.get(i.id)!)).toBe(r.precos.get(i.id));
  });
  it("valor unitário com centavos", () => {
    const i = { id: 1, quantidade: 1, custoComIpi: 812.33, multiplicador: 1, desconto: 0, encargos: 0.4, semArredondar: true };
    const m = multiplicadorParaPreco(i, 1500.37)!;
    expect(precoAjuste(i, m)).toBe(1500.37);
  });
});
