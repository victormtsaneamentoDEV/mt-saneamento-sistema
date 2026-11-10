import { describe, expect, it } from "vitest";
import { separarLocal, transformarClientes, validarCpf } from "../src/clientes";

const CAB = ["CHAVE_CLIENTE", "ID", "RAZÃO SOCIAL", "CNPJ", "CONTATO", "TELEFONE", "EMAIL", "LOCAL", "QTD_PROPOSTAS", "ULTIMA_PROPOSTA", "VENDEDOR"];

describe("transformarClientes", () => {
  const r = transformarClientes([
    CAB,
    ["2 | SEM CNPJ | CLI-0001", "CLI-0001", "2", null, "30", "25", "8", "20", 4, null, "603.35"],
    ["x", "CLI-0002", "3w engenharia e construcao ltda", "29.284.091/0001-16", "VANESSA", "(42) 3848-2888", "Vanessa@3W.com", "TERRA ROXA/PR", 4, null, "Marco Antônio"],
    ["x", "CLI-0003", "Construtora Brasil Infraestrutura LTDA", "26.475.981/0001-17", null, null, "email-ruim", "CUIABÁ/MT", 1, null, "Victor"],
    ["x", "CLI-0004", "Outra com mesmo CNPJ", "26.475.981/0001-17", null, null, null, "CUIABÁ/MT", 1, null, null],
    ["x", "CLI-0005", "CNPJ errado LTDA", "11.111.111/0001-11", null, null, null, "SORRISO", 1, null, null],
  ]);

  it("rejeita razão social inválida (lixo da planilha)", () => {
    expect(r.rejeitados).toEqual([{ id: "CLI-0001", motivo: 'razão social inválida: "2"' }]);
  });

  it("normaliza nome, documento, e-mail, cidade e UF", () => {
    expect(r.clientes[0]).toEqual({
      codigo_legado: "CLI-0002",
      razao_social: "3W ENGENHARIA E CONSTRUCAO LTDA",
      documento: "29284091000116",
      contato: "VANESSA",
      telefone: "(42) 3848-2888",
      email: "vanessa@3w.com",
      cidade: "TERRA ROXA",
      uf: "PR",
      vendedor_legado: "Marco Antônio",
    });
  });

  it("CNPJ inválido ou repetido: importa sem documento e avisa", () => {
    expect(r.clientes.find((c) => c.codigo_legado === "CLI-0004")?.documento).toBeNull();
    expect(r.clientes.find((c) => c.codigo_legado === "CLI-0005")?.documento).toBeNull();
    expect(r.avisos.some((a) => /CLI-0004.*mesmo CNPJ/.test(a))).toBe(true);
    expect(r.avisos.some((a) => /CLI-0005.*inválido/.test(a))).toBe(true);
    expect(r.avisos.some((a) => /CLI-0003.*e-mail "email-ruim"/.test(a))).toBe(true);
  });
});

describe("utilitários", () => {
  it("separarLocal", () => {
    expect(separarLocal("CUIABÁ/MT")).toEqual({ cidade: "CUIABÁ", uf: "MT" });
    expect(separarLocal("Várzea Grande - MT")).toEqual({ cidade: "VÁRZEA GRANDE", uf: "MT" });
    expect(separarLocal("SORRISO")).toEqual({ cidade: "SORRISO", uf: null });
  });
  it("validarCpf", () => {
    expect(validarCpf("529.982.247-25")).toBe(true);
    expect(validarCpf("529.982.247-24")).toBe(false);
    expect(validarCpf("111.111.111-11")).toBe(false);
  });
});
