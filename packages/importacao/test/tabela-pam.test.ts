import { describe, expect, it } from "vitest";
import { dataIso, lerTabelaPam, percentual } from "../src/tabela-pam";

const CAB = [null, "ITEM", "DESCRIÇÃO SAP", "FIGURA SAP", "CÓD SAP", "USINA", "Aplicação", "NCM", "Unid", "Peso Unit", "ICMS  %", "IPI  %", "R$ UNIT S/ IPI", "R$ UNIT C/ IPI"];

function arquivo(entrega = "MT - Cuiabá"): unknown[][] {
  return [
    [null, null, null, null, "TABELA DE PREÇOS - DISTRIBUIÇÃO"],
    [null, "Distribuidor:", null, null, "GOMES & ARAÚJO E CIA", null, null, null, null, null, "Data Emissão Tabela:", null, null, new Date("2026-09-01T00:00:00Z")],
    [null, "Condição de Pagamento:", null, null, "60 dias líquido"],
    [null, "Condição de Entrega:", null, null, entrega, null, null, null, null, null, "Nº registro CRM (GO)", null, null, "001-002"],
    [null, "Validade desta tabela:", null, null, "31-12-2026"],
    [],
    CAB,
    [null, 1, "TUBO", "TK10JGSAZ 80 6000", "E344605-02", "B200 - Centro Barra Mansa", "Água", "0073030000", "M", 14.84, 7, 3.25, 285.16, 294.4277],
    [null, 2, "RSGV", "R24B_PVC 50/60", 344876, "B200", "", "0084", "PEÇ", 3, 4, 0, 224.29, 224.29],
    [null, 3, "RSGV", "R24B_PVC 50/60", 344876, "B200", "", "0084", "PEÇ", 3, 4, 0, 224.29, 224.29],
    [null, 4, "RSGV", "OUTRO", 999, "B200", "", "0084", "KG", 3, 4, 0, 1, 1],
    [null, 5, "CURVA", "C90", 555, "B200", "", "0084", "PEÇ", 3, 4, 6.5, "x", 1],
    [null, 6, "CARRETEL", "CLC.10XP 500", "E305579-01", "", "", "", "PEÇ", "#N/A", "", "", "Sob Consulta", "Sob Consulta"],
    [],
  ];
}

describe("lerTabelaPam", () => {
  const r = lerTabelaPam(arquivo(), { arquivo: "TP GOMES 8442-CIF-MT 001-002.xlsx" });

  it("lê os metadados: CIF, emissão, registro, validade", () => {
    expect(r.meta).toMatchObject({
      marca: "PAM",
      modalidade: "CIF",
      emitida_em: "2026-09-01",
      registro: "001-002",
      validade: "31-12-2026",
      condicao_pagamento: "60 dias líquido",
      condicao_entrega: "MT - Cuiabá",
    });
  });

  it("FOB pela condição de entrega", () => {
    expect(lerTabelaPam(arquivo("FOB-MT")).meta.modalidade).toBe("FOB");
  });

  it("converte unidade, IPI e junta descrição + figura", () => {
    expect(r.itens[0]).toMatchObject({
      codigo: "E344605-02",
      descricao: "TUBO TK10JGSAZ 80 6000",
      unidade: "M",
      ipi: 0.0325,
      icms: 0.07,
      preco_sem_ipi: 285.16,
      preco_com_ipi: 294.4277,
      aplicacao: "Água",
    });
    expect(r.itens[1]).toMatchObject({ codigo: "344876", unidade: "UN", ipi: 0 });
  });

  it("linhas repetidas iguais: importa uma vez e avisa", () => {
    expect(r.itens.filter((i) => i.codigo === "344876")).toHaveLength(1);
    expect(r.avisos[0]).toMatch(/344876 repetido/);
  });

  it("rejeita unidade desconhecida e preço inválido, com o motivo", () => {
    expect(r.rejeitadas.map((x) => x.motivo)).toEqual([
      'código 999: unidade desconhecida "KG"',
      "código 555: preço ou IPI inválido",
      'código E305579-01: "Sob Consulta" (sem preço na tabela)',
    ]);
    expect(r.itens).toHaveLength(2);
  });

  it("aba antiga sem metadados: usa data e modalidade informadas", () => {
    const antiga = [CAB.slice(1), [1, "TUBO", "TK9 80", "E1", "B200", "Água", "0073", "M", 14, 7, 3.25, 100, 103.25]];
    const x = lerTabelaPam(antiga, { emitidaEm: "2025-06-13", modalidade: "CIF" });
    expect(x.meta).toMatchObject({ emitida_em: "2025-06-13", modalidade: "CIF", registro: "" });
    expect(x.itens[0]).toMatchObject({ codigo: "E1", preco_com_ipi: 103.25 });
  });

  it("erro claro quando não é tabela da PAM", () => {
    expect(() => lerTabelaPam([["Nome", "Preço"], ["x", 1]])).toThrow(/cabeçalho da tabela/);
    expect(() => lerTabelaPam([CAB.slice(1), [1, "TUBO", "X", "E1", "B", "", "", "M", 1, 1, 3.25, 1, 1]])).toThrow(/CIF ou FOB/);
  });
});

describe("utilitários", () => {
  it("datas", () => {
    expect(dataIso("31-12-2026")).toBe("2026-12-31");
    expect(dataIso("01/09/26")).toBe("2026-09-01");
    expect(dataIso(46266)).toBe("2026-09-01");
    expect(dataIso("ontem")).toBeNull();
  });
  it("percentual", () => {
    expect(percentual(3.25)).toBe(0.0325);
    expect(percentual(6.5)).toBe(0.065);
    expect(percentual(0)).toBe(0);
    expect(percentual(0.0325)).toBe(0.0325);
  });
});
