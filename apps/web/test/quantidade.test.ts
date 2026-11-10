import { describe, expect, it } from "vitest";
import { erroQuantidade, exigeMotivo, lerQuantidade, marcaSugerida, tiraDaMarca } from "@/lib/quantidade";

describe("lerQuantidade (padrão brasileiro)", () => {
  it.each([
    ["10", 10],
    ["1,5", 1.5],
    ["1.250,5", 1250.5],
    ["1.250", 1250],
    ["2.5", 2.5],
    [" 7 ", 7],
  ])("%s → %s", (t, n) => expect(lerQuantidade(t)).toBe(n));
  it.each(["", "abc", "1,2,3", "-5", "1..2"])("rejeita %j", (t) => expect(lerQuantidade(t)).toBeNull());
});

describe("erroQuantidade por unidade", () => {
  it("UN não aceita fração; M e MM aceitam", () => {
    expect(erroQuantidade("2,5", "UN")).toMatch(/fracionada/);
    expect(erroQuantidade("2", "UN")).toBeNull();
    expect(erroQuantidade("2,5", "M")).toBeNull();
    expect(erroQuantidade("0", "M")).toMatch(/maior que zero/);
    expect(erroQuantidade("", "UN")).toMatch(/Digite/);
  });
});

describe("regras do formulário", () => {
  const marcas = [
    { id: 1, nome: "PAM" },
    { id: 2, nome: "ANGOLINI" },
    { id: 5, nome: "SEM MARCA" },
  ];
  it("entrada sugere a marca preferida (PAM)", () => {
    expect(marcaSugerida("ENTRADA", marcas, { "SEM MARCA": 40 })).toBe(1);
  });
  it("saída sugere a marca com mais saldo", () => {
    expect(marcaSugerida("SAIDA", marcas, { PAM: 2, "SEM MARCA": 40 })).toBe(5);
    expect(marcaSugerida("SAIDA", marcas, {})).toBe(1);
  });
  it("motivo obrigatório em ajuste e transferência", () => {
    expect(exigeMotivo("SAIDA")).toBe(false);
    expect(exigeMotivo("AJUSTE_SAIDA")).toBe(true);
    expect(exigeMotivo("TRANSFERENCIA")).toBe(true);
    expect(tiraDaMarca("TRANSFERENCIA")).toBe(true);
    expect(tiraDaMarca("ENTRADA")).toBe(false);
  });
});
