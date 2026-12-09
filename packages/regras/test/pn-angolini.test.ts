import { describe, expect, it } from "vitest";
import { acrescimoPnAngolini, descricaoComPn, flangesDaPeca } from "../src/pn-angolini";

describe("PN 16/25 sobre a tabela Angolini (PN 10)", () => {
  it("conta os flanges pela sigla", () => {
    expect(flangesDaPeca("CURVA 90' FD FF10 DN 500")).toBe(2);
    expect(flangesDaPeca("TE FD FFF10 DN 600 X 600")).toBe(3);
    expect(flangesDaPeca("TE FD BBF JGSF DN 1000 X 200")).toBe(1);
    expect(flangesDaPeca("TOCO FD PF10 DN 500 X 0,50")).toBe(1);
    expect(flangesDaPeca("TE FD JMF DN 500 X 500")).toBe(1);
    expect(flangesDaPeca("FLANGE CEGO FD DN 1000")).toBe(1);
    expect(flangesDaPeca("CRUZETA FD FFFF10 DN 400")).toBe(4);
    expect(flangesDaPeca("CURVA 45' FD BB JGS DN 600")).toBe(0);
  });
  it("conexões PN 16 acima de DN 300 e PN 25", () => {
    expect(acrescimoPnAngolini("TOCO FD PF10 DN 500 X 0,50", 16)).toEqual({ percentual: 20, descricao: "TOCO FD PF16 DN 500 X 0,50" });
    expect(acrescimoPnAngolini("REDUCAO CONC. FD FF10 DN 600 X 500", 16)).toMatchObject({ percentual: 25, descricao: "REDUCAO CONC. FD FF16 DN 600 X 500" });
    expect(acrescimoPnAngolini("TE FD FFF10 DN 700 X 400", 16)).toMatchObject({ percentual: 30 });
    expect(acrescimoPnAngolini("CRUZETA FD FFFF10 DN 400", 16)).toMatchObject({ percentual: 30 });
    expect(acrescimoPnAngolini("CURVA 90' FD FF10 DN 300", 16)).toMatchObject({ percentual: 0 });
    expect(acrescimoPnAngolini("TE FD BBF JGSF DN 600 X 100 JGSF", 25)).toMatchObject({ percentual: 25 });
    expect(acrescimoPnAngolini("CURVA 90' FD FF10 DN 400", 25)).toMatchObject({ percentual: 30, descricao: "CURVA 90' FD FF25 DN 400" });
    expect(acrescimoPnAngolini("TE FD FFF10 DN 200 X 100", 25)).toMatchObject({ percentual: 35 });
    expect(acrescimoPnAngolini("CURVA 90' FD FF10 DN 80", 25)).toMatchObject({ percentual: 0 });
    expect(acrescimoPnAngolini("CURVA 45' FD BB JGS DN 600", 16)).toEqual({ erro: "Peça sem flange: a PN não se aplica." });
  });
  it("JDTA", () => {
    expect(acrescimoPnAngolini("JUNTA DESM.TRAVADA AXIALMENTE PN10 FD DN 200", 16)).toEqual({ percentual: 10, descricao: "JUNTA DESM.TRAVADA AXIALMENTE PN16 FD DN 200" });
    expect(acrescimoPnAngolini("JUNTA DESM.TRAVADA AXIALMENTE PN10 FD DN 500", 16)).toMatchObject({ percentual: 30 });
    expect(acrescimoPnAngolini("JUNTA DESM.TRAVADA AXIALMENTE PN10 FD DN 150", 16)).toMatchObject({ percentual: 0 });
    expect(acrescimoPnAngolini("JUNTA DESM.TRAVADA AXIALMENTE PN10 FD DN.1000", 25)).toMatchObject({ percentual: 50 });
    expect(acrescimoPnAngolini("JUNTA DESM.TRAVADA AXIALMENTE PN10 FD DN 80", 25)).toMatchObject({ percentual: 0 });
  });
  it("descrição sem sigla ganha a PN no fim", () => {
    expect(descricaoComPn("FLANGE CEGO FD DN 1000", 16)).toBe("FLANGE CEGO FD DN 1000 PN 16");
  });
});
