import { describe, expect, it } from "vitest";
import { lerNumero, lerPlanilhaEstoque, lerPlanilhaEstoqueAbas } from "../src/planilha-estoque";

describe("planilha do estoque", () => {
  it("acha o cabeçalho abaixo do título e lê as colunas", () => {
    const r = lerPlanilhaEstoque([
      ["CONTAGEM DO ESTOQUE - NOVEMBRO"],
      [],
      ["Código", "Descrição", "Marca", "Un", "Qtd", "Custo unit."],
      ["dea87872", "ANEL ABF DN 100", "SEM MARCA", "UN", 10, "R$ 3,00"],
      ["", "CURVA C90FF DN 150", "PAM", "un", "12", ""],
      ["", "", "", "", "TOTAL", ""],
    ]);
    expect(r.colunas).toMatchObject({ codigo: "Código", descricao: "Descrição", marca: "Marca", unidade: "Un", quantidade: "Qtd", custo: "Custo unit." });
    expect(r.itens).toEqual([
      { linha: 4, codigo: "dea87872", descricao: "ANEL ABF DN 100", marca: "SEM MARCA", quantidade: 10, custo: 3, unidade: "UN", categoria: null },
      { linha: 5, codigo: null, descricao: "CURVA C90FF DN 150", marca: "PAM", quantidade: 12, custo: null, unidade: "UN", categoria: null },
    ]);
  });

  it("no modelo do sistema, lê QUANTIDADE CONTADA e ignora SALDO NO SISTEMA", () => {
    const r = lerPlanilhaEstoque([
      ["CÓDIGO", "DESCRIÇÃO", "CATEGORIA", "UNIDADE", "MARCA", "SALDO NO SISTEMA", "QUANTIDADE CONTADA", "CUSTO COM IPI"],
      ["X1", "PRODUTO 1", "CAT", "UN", "PAM", 5, 7, null],
      ["X2", "PRODUTO 2", "CAT", "UN", "PAM", 5, null, null],
    ]);
    expect(r.colunas.quantidade).toBe("QUANTIDADE CONTADA");
    expect(r.colunas.custo).toBe("CUSTO COM IPI");
    expect(r.itens).toHaveLength(1); // linha sem contagem e sem custo fica de fora
    expect(r.itens[0]).toMatchObject({ codigo: "X1", quantidade: 7, categoria: "CAT" });
  });

  it("recusa quantidade inválida ou negativa", () => {
    const r = lerPlanilhaEstoque([
      ["PRODUTO", "QUANTIDADE"],
      ["A", "dez"],
      ["B", -2],
      ["C", "1.250"],
    ]);
    expect(r.rejeitadas.map((x) => x.linha)).toEqual([2, 3]);
    expect(r.itens).toEqual([expect.objectContaining({ descricao: "C", quantidade: 1250 })]);
  });

  it("sem cabeçalho reconhecido: erro claro", () => {
    expect(() => lerPlanilhaEstoque([["A", "B"], [1, 2]])).toThrow(/cabeçalho/);
  });

  it("pula abas sem cabeçalho", () => {
    const r = lerPlanilhaEstoqueAbas([
      { nome: "Capa", linhas: [["Estoque MT"]] },
      { nome: "Itens", linhas: [["DESCRIÇÃO", "SALDO"], ["X", 3]] },
    ]);
    expect(r.aba).toBe("Itens");
    expect(r.itens[0]!.quantidade).toBe(3);
  });

  it("números no jeito brasileiro", () => {
    expect(lerNumero("1.234,56")).toBe(1234.56);
    expect(lerNumero("R$ 12,5")).toBe(12.5);
    expect(lerNumero("2,5")).toBe(2.5);
    expect(lerNumero("2.5")).toBe(2.5);
    expect(lerNumero("10 un")).toBe(10);
    expect(lerNumero("")).toBeNull();
    expect(Number.isNaN(lerNumero("abc"))).toBe(true);
  });
});
