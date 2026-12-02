import { describe, expect, it } from "vitest";
import { dnPrincipal, marcaDoCusto } from "../src/fonte-custo";

describe("custo de curva, tê e redução: PAM até DN 300, Angolini acima", () => {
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
    expect(marcaDoCusto("VÁLVULA R23 DN 400")).toBeNull();
    expect(marcaDoCusto("TUBO TK9JGSAZ 400 6000")).toBeNull();
    expect(marcaDoCusto("TAMPÃO PAMREX 800")).toBeNull();
  });
});
