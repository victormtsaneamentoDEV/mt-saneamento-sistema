import { describe, expect, it } from "vitest";
import { codigoAngolini, lerTabelaAngolini, montarDescricao } from "../src/tabela-angolini";

describe("montarDescricao (casos reais da tabela Angolini)", () => {
  it.each([
    ["ADAPTADOR FD PB JGS/PVC DN  50/DE 60", " DN  65/DE 75", "ADAPTADOR FD PB JGS/PVC DN 65/DE 75", false],
    ["JUNTA GIBAULT FIBROC. CL.20 DN  75", "DN 100", "JUNTA GIBAULT FIBROC. CL.20 DN 100", false],
    ["CURVA 90' DISSIMETRICA FF DN 100 X  75", "100 X  80", "CURVA 90' DISSIMETRICA FF DN 100 X 80", false],
    ["JUNTA GIBAULT ADAPTAD. CA30/PVC DN  50- ", "CA20/PVC DN  75- 101x 87", "JUNTA GIBAULT ADAPTAD. CA20/PVC DN 75- 101x 87", false],
    ["COLAR TOMADA FD DN  50 X 3/4\"", "CRIVOS DE ACO C/FLANGE DN  50", "CRIVOS DE ACO C/FLANGE DN 50", true],
  ])("%s + %j", (base, cont, esperado, nova) => {
    expect(montarDescricao(base, cont)).toEqual({ descricao: esperado, novaBase: nova });
  });
});

describe("codigoAngolini", () => {
  it.each([
    [1.01, "1.01"],
    [2.2, "2.20"],
    [1.035, "1.035"],
    [74.1, "74.10"],
    [14.1, "14.10"],
  ])("%s → %s", (n, s) => expect(codigoAngolini(n)).toBe(s));
});

describe("lerTabelaAngolini", () => {
  const linhas: unknown[][] = [
    ["  ANGOLINI & ANGOLINI LTDA"],
    ["TABELA CONEXÕES - SETEMBRO 2026"],
    [],
    [null, null, null, null, null, "ÁGUA", null, "ESGOTO"],
    ["CÓDIGO", "DESCRIÇÃO", "UNITÁRIO", "PESO", "IPI", "UNITÁRIO C/IPI", null, "UNITÁRIO C/IPI"],
    [1.01, "ADAPTADOR FD PB JGS/PVC DN  50/DE 60", 57.37311162787383, 1.5, 3.25, 59.23773775577973, null, 62.19962464356872],
    [1.02, " DN  65/DE 75", 73.92401806054107, 2.5, 3.25, 76.32654864750864, null, 80.14287607988409],
    [null, null, 0, null, null, 0, null, 0],
    [14.01, "CAP.C/BOLSA JE DN  50", 64.33, 1.9, 3.25, 66.42, null, 69.74],
    [14.02, " DN  60", 0, 3, 3.25, 0, null, 0],
    [14.03, "CRIVOS DE ACO C/FLANGE DN  50", 10, 1, 3.25, 10.325, null, 10.84],
    [14.04, " DN  75", 20, 1, 3.25, 20.65, null, 21.68],
  ];
  const r = lerTabelaAngolini(linhas, { arquivo: "Planilha MT: ANGOLINI - 09.2026 - FOB" });

  it("lê mês/ano do título e assume FOB", () => {
    expect(r.meta).toMatchObject({ marca: "ANGOLINI", modalidade: "FOB", emitida_em: "2026-09-01" });
  });

  it("remonta o nome completo e guarda preço de água e de esgoto", () => {
    expect(r.itens[1]).toMatchObject({
      codigo: "1.02",
      descricao: "ADAPTADOR FD PB JGS/PVC DN 65/DE 75",
      unidade: "UN",
      ipi: 0.0325,
      preco_sem_ipi: 73.924,
      preco_com_ipi: 76.3265,
      preco_com_ipi_esgoto: 80.1429,
    });
    expect(r.itens[1]!.preco_sem_ipi_esgoto).toBeCloseTo(80.1429 / 1.0325, 3);
  });

  it("produto novo dentro do grupo vira base para as linhas seguintes", () => {
    expect(r.itens.find((i) => i.codigo === "14.04")?.descricao).toBe("CRIVOS DE ACO C/FLANGE DN 75");
  });

  it("linha sem preço é rejeitada com motivo; separadores são ignorados", () => {
    expect(r.rejeitadas).toEqual([{ linha: 10, motivo: "código 14.02 (CAP.C/BOLSA JE DN 60): sem preço" }]);
    expect(r.itens).toHaveLength(5);
  });

  it("tabela antiga sem coluna de esgoto", () => {
    const antiga = [
      ["CÓDIGO", "DESCRIÇÃO", "UNITÁRIO", "PESO", "IPI", "UNITÁRIO C/IPI", "CUSTO MT"],
      [1.01, "ADAPTADOR PB JGS/PVC DN 50/DE 60", 52.157, 1.5, 3.25, 53.8525, 48.4672],
    ];
    const x = lerTabelaAngolini(antiga, { emitidaEm: "2026-05-28" });
    expect(x.itens[0]).toMatchObject({ preco_com_ipi: 53.8525, preco_com_ipi_esgoto: null });
    expect(x.meta.emitida_em).toBe("2026-05-28");
  });
});
