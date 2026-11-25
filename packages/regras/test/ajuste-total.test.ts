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
