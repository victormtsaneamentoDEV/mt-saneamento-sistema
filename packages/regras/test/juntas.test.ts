import { describe, expect, it } from "vitest";
import { bolsasDoItem, dnsDaDescricao, ehJuntaPam, quantidadeJuntas } from "../src";

describe("juntas travadas (JTI/JTE) por bolsa", () => {
  it("DNs da descrição", () => {
    expect(dnsDaDescricao("CURVA C45 JGS DN 150")).toEqual([150]);
    expect(dnsDaDescricao("REDUÇÃO PONTA BOLSA JGS 200X100")).toEqual([200, 100]);
    expect(dnsDaDescricao("TUBO TK9JGSAZ 150 6000")).toEqual([150]);
    expect(dnsDaDescricao("EXTREM-FL-BOL EFJGS.10/16/25/40_EPDM 80")).toEqual([80]);
    expect(dnsDaDescricao("TUBO PONTA E BOLSA K9 JGS ÁGUA DN 300 (BARRAS DE 6 M)")).toEqual([300]);
  });
  it("bolsas de cada peça", () => {
    expect(bolsasDoItem("CURVA C90 JGS DN 200")).toEqual([{ dn: 200, porPeca: 2 }]);
    expect(bolsasDoItem("CURVA-BOL C11JGS 100")).toEqual([{ dn: 100, porPeca: 2 }]);
    expect(bolsasDoItem("TÊ JGS DN 200 X 100")).toEqual([{ dn: 200, porPeca: 2 }, { dn: 100, porPeca: 1 }]);
    expect(bolsasDoItem("TÊ JGS DN 150 X 150")).toEqual([{ dn: 150, porPeca: 3 }]);
    expect(bolsasDoItem("TÊ JGSF DN 300 X 100")).toEqual([{ dn: 300, porPeca: 2 }]);
    expect(bolsasDoItem("TÊ-BOL-FL CTJGSF.10 300 250")).toEqual([{ dn: 300, porPeca: 2 }]);
    expect(bolsasDoItem("REDUÇÃO PONTA BOLSA JGS 200X100")).toEqual([{ dn: 200, porPeca: 1 }]);
    expect(bolsasDoItem("REDUÇÃO-BOL CRJGS 350 200")).toEqual([{ dn: 350, porPeca: 1 }, { dn: 200, porPeca: 1 }]);
    expect(bolsasDoItem("EXTREMIDADE FLANGE BOLSA DN 100")).toEqual([{ dn: 100, porPeca: 1 }]);
    expect(bolsasDoItem("TUBO TFJGS.10/16 150 2700")).toEqual([{ dn: 150, porPeca: 1 }]);
    expect(bolsasDoItem("TUBO PONTA E BOLSA K9 ESGOTO DN 200 (BARRAS DE 6 M)")).toEqual([{ dn: 200, porPeca: 1 }]);
    expect(bolsasDoItem("CAP CKJGS_VG 100")).toEqual([{ dn: 100, porPeca: 1 }]);
    // Descrição do jeito que o vendedor escreve no orçamento.
    expect(bolsasDoItem("CURVA 45° FOFO C/ BOLSAS JGS NBR 15420 - DN 200")).toEqual([{ dn: 200, porPeca: 2 }]);
  });
  it("sem bolsa JGS: sem opção", () => {
    expect(bolsasDoItem("CURVA C90 FF DN 200")).toEqual([]);
    expect(bolsasDoItem("ANEL JGS DN 100")).toEqual([]);
    expect(bolsasDoItem("TUBO TFL.10 300 1200")).toEqual([]);
    expect(bolsasDoItem("VALVULA EURO 23 DN 100")).toEqual([]);
    expect(bolsasDoItem("LUVA-DE-CORRER LJE 100 314")).toEqual([]);
  });
  it("quantidade: peças × bolsas; tubo em metro = barras de 6 m", () => {
    expect(quantidadeJuntas({ dn: 200, porPeca: 2 }, 5, "UN", "CURVA C90 JGS DN 200")).toBe(10);
    expect(quantidadeJuntas({ dn: 300, porPeca: 1 }, 96, "M", "TUBO PONTA E BOLSA K9 JGS ÁGUA DN 300 (BARRAS DE 6 M)")).toBe(16);
    expect(quantidadeJuntas({ dn: 300, porPeca: 1 }, 100, "M", "TUBO TK9JGSAZ 300 6000")).toBe(17);
    expect(quantidadeJuntas({ dn: 700, porPeca: 1 }, 70, "M", "TUBO TK9JGSAZ 700 7000")).toBe(10);
  });
  it("acha a junta da PAM pelo DN", () => {
    expect(ehJuntaPam("JTI", "ANEL-DE-TRAVA-INTERN ATIEPDM 200", 200)).toBe(true);
    expect(ehJuntaPam("JTI", "ANEL-DE-TRAVA-INTERN ATIEPDM_BR 250", 250)).toBe(true);
    expect(ehJuntaPam("JTE", "KIT-DE-TRAV-EXT KIT_JTE 300", 300)).toBe(true);
    expect(ehJuntaPam("JTE", "KIT-DE-TRAV-EXT KIT_JTE 300", 350)).toBe(false);
  });
});
