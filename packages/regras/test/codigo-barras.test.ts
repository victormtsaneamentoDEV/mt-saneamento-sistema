import { describe, expect, it } from "vitest";
import { code128, codigoBarrasValido, PADROES_CODE128 } from "../src/codigo-barras";

describe("Code 128", () => {
  it("tabela: 107 padrões, cada um com 11 módulos (stop 13) e todos diferentes", () => {
    expect(PADROES_CODE128).toHaveLength(107);
    PADROES_CODE128.forEach((p, i) => expect([...p].reduce((a, c) => a + Number(c), 0)).toBe(i === 106 ? 13 : 11));
    expect(new Set(PADROES_CODE128).size).toBe(107);
  });

  it("monta start B + dados + verificador + stop", () => {
    // "PJJ123C" (exemplo clássico): verificador = (104 + Σ valor×posição) mod 103 = 55
    const m = code128("PJJ123C");
    expect(m.length).toBe(6 * (1 + 7 + 1) + 7);
    expect(m.slice(0, 6).join("")).toBe("211214"); // start B
    expect(m.slice(6 * 8, 6 * 9).join("")).toBe(PADROES_CODE128[55]);
    expect(m.slice(-7).join("")).toBe("2331112");
  });

  it("recusa caracteres fora do padrão", () => {
    expect(codigoBarrasValido("CURVAC1-0339")).toBe(true);
    expect(codigoBarrasValido("ÇÃO")).toBe(false);
    expect(() => code128("")).toThrow();
  });
});
