import { describe, expect, it } from "vitest";
import { dnPrincipal, marcaDoCusto } from "../src/fonte-custo";

describe("custo das conexões: PAM até DN 300, Angolini acima", () => {
  it("lê o DN principal da PAM e da Angolini", () => {
    expect(dnPrincipal("TÊ-BOL TJGS 300 150")).toBe(300);
    expect(dnPrincipal("CURVA-BOL C90JGS_NG_SP 400")).toBe(400);
    expect(dnPrincipal("REDUCAO BB JM DN 300 X 150")).toBe(300);
    expect(dnPrincipal("REDUCAO CONC. FD FF10 DN 400 X 300 L=200")).toBe(400);
    expect(dnPrincipal("CURVA 90' FD FF10 DN 500")).toBe(500);
  });
  it("escolhe a marca", () => {
    expect(marcaDoCusto("CURVA-FLS C90FF.10/16_SP 150")).toBe("PAM");
    expect(marcaDoCusto("TÊ-BOL TJGS 300 150")).toBe("PAM");
    expect(marcaDoCusto("TE FD JMF DN 600 X 200")).toBe("ANGOLINI");
    expect(marcaDoCusto("REDUÇÃO-FLS RFF.10 400 300")).toBe("ANGOLINI");
    expect(marcaDoCusto("EXTREMIDADE FLANGE BOLSA DN 400")).toBe("ANGOLINI");
    expect(marcaDoCusto("LUVA DE CORRER JM DN 350")).toBe("ANGOLINI");
    expect(marcaDoCusto("CAP.C/BOLSA JE DN 400 JGS")).toBe("ANGOLINI");
    expect(marcaDoCusto("CRUZETA FD BBBB JGS DN 400 X 100 JGS")).toBe("ANGOLINI");
    expect(marcaDoCusto("JUNÇÃO FD FFF10 DN 350 X 200")).toBe("ANGOLINI");
    expect(marcaDoCusto("EXTRE-FL-BOL EFJGS.10 200")).toBe("PAM");
    expect(marcaDoCusto("LUVA-DE-CORRER CLCRJM_SP 300")).toBe("PAM");
    expect(marcaDoCusto("FLANGE AVULSO PN 10 DN 400")).toBeNull();
    expect(marcaDoCusto("COLAR TOMADA FFD DN 400 X 3/4\"")).toBeNull();
    expect(marcaDoCusto("VÁLVULA R23 DN 400")).toBeNull();
    expect(marcaDoCusto("TUBO TK9JGSAZ 400 6000")).toBeNull();
    expect(marcaDoCusto("TAMPÃO PAMREX 800")).toBeNull();
  });
  it("carretel, placa e adaptador só Angolini; Ultraquick/Ultralink só PAM (Victor, 09/12/2026)", () => {
    expect(marcaDoCusto("CARRETEL-COMPLETO CLC.10 100")).toBe("ANGOLINI");
    expect(marcaDoCusto("PLACA-DE-REDUÇÃO PR.10 200 100")).toBe("ANGOLINI");
    expect(marcaDoCusto("ADAPTADOR ADAPTJGSKLIKSO_PECB 100 100")).toBe("ANGOLINI");
    expect(marcaDoCusto("ADP ULTRAQUICK D 100")).toBe("PAM");
    expect(marcaDoCusto("LUVA ULTRALINKNGA.16 400")).toBe("PAM");
    expect(marcaDoCusto("ADP ULTRAPEAD_R08 100 110")).toBe("PAM");
    expect(marcaDoCusto("ULTRAQUICK D DN 100 NG DE 97 A 127")).toBe("PAM");
  });
});
