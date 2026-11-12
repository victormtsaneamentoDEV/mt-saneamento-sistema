import { describe, expect, it } from "vitest";
import { descricaoParaPdf } from "../src/lib/proposta/dados";

describe("descrição do item no PDF", () => {
  it("tira DN e PN e deixa em maiúsculas", () => {
    expect(descricaoParaPdf("Flange soldável, PN10, DN150 mm")).toBe("FLANGE SOLDÁVEL, 10, 150 MM");
    expect(descricaoParaPdf("Junta para flange PN 16 DN 100")).toBe("JUNTA PARA FLANGE 16 100");
    expect(descricaoParaPdf("FLANGE AVULSO FD S/ROSCA PN10/16/25 DN 800")).toBe("FLANGE AVULSO FD S/ROSCA 10/16/25 800");
    expect(descricaoParaPdf("TE FD FFF10 DN 800 X 200")).toBe("TE FD FFF10 800 X 200");
    expect(descricaoParaPdf("Colar tomada dn 900 x 25")).toBe("COLAR TOMADA 900 X 25");
  });

  it("não mexe em códigos que só contêm as letras (FFF10, C45FF.10, TFL.10)", () => {
    expect(descricaoParaPdf("CURVA-FLS C45FF.10 250")).toBe("CURVA-FLS C45FF.10 250");
    expect(descricaoParaPdf("TUBO TFL.10 300 1200")).toBe("TUBO TFL.10 300 1200");
    expect(descricaoParaPdf("ADAPTADOR FD PB JGS/PVC DN 65/DE 75")).toBe("ADAPTADOR FD PB JGS/PVC 65/DE 75");
  });
});
