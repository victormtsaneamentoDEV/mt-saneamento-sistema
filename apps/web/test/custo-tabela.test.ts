import { describe, expect, it } from "vitest";
import { custoItemTabela } from "../src/lib/custo-tabela";

// Valores reais das tabelas vigentes (09/2026).
const angoliniTe = {
  marca: "ANGOLINI",
  ipi: "0.0325",
  preco_sem_ipi: "16170.0000",
  preco_com_ipi: "16695.5250",
  preco_sem_ipi_esgoto: null,
  preco_com_ipi_esgoto: null,
};
const pamCurva = {
  marca: "PAM",
  ipi: "0.0325",
  preco_sem_ipi: "1800.5300",
  preco_com_ipi: "1859.0472",
  preco_sem_ipi_esgoto: null,
  preco_com_ipi_esgoto: null,
};

describe("custo de item de tabela", () => {
  it("Angolini: custo sem IPI e IPI 0", () => {
    expect(custoItemTabela(angoliniTe, "ÁGUA")).toEqual({ custo: 16170, ipi: 0 });
  });

  it("Angolini sem a coluna 'sem IPI': tira o IPI do preço com IPI", () => {
    expect(custoItemTabela({ ...angoliniTe, preco_sem_ipi: null }, "ÁGUA")).toEqual({ custo: 16170, ipi: 0 });
  });

  it("Angolini esgoto usa o preço de esgoto sem IPI", () => {
    const t = { ...angoliniTe, preco_sem_ipi_esgoto: "17000.0000", preco_com_ipi_esgoto: "17552.5000" };
    expect(custoItemTabela(t, "ESGOTO")).toEqual({ custo: 17000, ipi: 0 });
    expect(custoItemTabela(t, "ÁGUA")).toEqual({ custo: 16170, ipi: 0 });
  });

  it("Fanuel: custo sem IPI e IPI 0", () => {
    const jdta = { marca: "FANUEL", ipi: "0.0000", preco_sem_ipi: "1672.0100", preco_com_ipi: "1672.0100", preco_sem_ipi_esgoto: null, preco_com_ipi_esgoto: null };
    expect(custoItemTabela(jdta, "ESGOTO")).toEqual({ custo: 1672.01, ipi: 0 });
  });

  it("PAM continua com IPI (custo com IPI e alíquota da tabela)", () => {
    expect(custoItemTabela(pamCurva, "ÁGUA")).toEqual({ custo: 1859.0472, ipi: 0.0325 });
  });
});
