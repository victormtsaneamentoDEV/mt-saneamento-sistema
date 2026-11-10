import { describe, expect, it } from "vitest";
import { lerCsv, lerListaItens } from "../src/lista-itens";

describe("lerListaItens", () => {
  it("acha o cabeçalho, aceita nomes variados e números em pt-BR", () => {
    const r = lerListaItens([
      ["LISTA DE MATERIAIS - OBRA X"],
      [],
      ["Item", "Qtde", "Unid.", "Custo c/ IPI", "Aplicação", "Cód SAP"],
      ["Joelho 45 graus ø 50 mm", "9", "UN", "38,00", "Água", ""],
      ["TUBO TK9JGSAZ 100 6000", 12, "M", "", "esgoto", "E341280-02"],
      ["Curva C45FF.10 600", "2", "pç", "R$ 7.388,00", "", ""],
      ["", "", "", "", "", ""],
    ]);
    expect(r.rejeitadas).toEqual([]);
    expect(r.itens).toEqual([
      { linha: 4, descricao: "Joelho 45 graus ø 50 mm", quantidade: 9, unidade: "UN", custo: 38, codigo: null, ipi: null, aplicacao: "ÁGUA" },
      { linha: 5, descricao: "TUBO TK9JGSAZ 100 6000", quantidade: 12, unidade: "M", custo: null, codigo: "E341280-02", ipi: null, aplicacao: "ESGOTO" },
      { linha: 6, descricao: "Curva C45FF.10 600", quantidade: 2, unidade: "UN", custo: 7388, codigo: null, ipi: null, aplicacao: null },
    ]);
  });

  it("rejeita com motivo: sem quantidade, unidade desconhecida, fração em UN", () => {
    const r = lerListaItens([
      ["DESCRIÇÃO", "QTD", "UN"],
      ["Item A", "0", "UN"],
      ["Item B", "2", "KG"],
      ["Item C", "1,5", "UN"],
      ["Item D", "1,5", "M"],
    ]);
    expect(r.rejeitadas.map((x) => x.motivo)).toEqual([
      '"Item A": quantidade inválida',
      '"Item B": unidade "KG" desconhecida (use UN, M ou MM)',
      '"Item C": UN não aceita fração',
    ]);
    expect(r.itens.map((i) => i.descricao)).toEqual(["Item D"]);
  });

  it("erro claro sem colunas obrigatórias", () => {
    expect(() => lerListaItens([["Nome", "Valor"], ["x", 1]])).toThrow(/descrição e quantidade/);
  });

  it("CSV com ; e aspas", () => {
    expect(lerCsv('DESCRIÇÃO;QTD\n"Luva; DN 100";3\n')).toEqual([["DESCRIÇÃO", "QTD"], ["Luva; DN 100", "3"], [""]]);
  });
});
