import { describe, expect, it } from "vitest";
import { contribuintePelaIe } from "../src";

describe("contribuinte de ICMS pela IE (30/11/2026)", () => {
  it("IE com dígitos = contribuinte", () => {
    expect(contribuintePelaIe("13.160.690-5", "CONSTRUTORA X LTDA")).toBe(true);
    expect(contribuintePelaIe("454.948.567.115", "EMPRESA SP")).toBe(true);
  });
  it("sem IE, ISENTO ou curta = não contribuinte", () => {
    expect(contribuintePelaIe(null, "CONSTRUTORA X LTDA")).toBe(false);
    expect(contribuintePelaIe("", "CONSTRUTORA X LTDA")).toBe(false);
    expect(contribuintePelaIe("ISENTO", "CONSTRUTORA X LTDA")).toBe(false);
  });
  it("órgão público nunca é contribuinte", () => {
    expect(contribuintePelaIe("13.000.000-1", "PREFEITURA MUNICIPAL DE CUIABA")).toBe(false);
    expect(contribuintePelaIe(null, "SAAE DE SINOP")).toBe(false);
  });
});
