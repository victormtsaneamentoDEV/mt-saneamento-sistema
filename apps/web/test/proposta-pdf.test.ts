import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { calcularLinhas, nomeArquivo } from "@/lib/proposta/dados";
import { gerarPdfProposta } from "@/lib/proposta/pdf";
import { BRASIL_INFRA } from "./fixtures/brasil-infra";

function temPdftotext(): boolean {
  try {
    execFileSync("pdftotext", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

describe("cálculo das linhas da proposta (igual ao PDF real da Brasil Infra)", () => {
  const { linhas, total } = calcularLinhas(BRASIL_INFRA.itens);
  it("total R$ 61.040,00", () => expect(total).toBe(61040));
  it("colunas sem IPI / IPI / total", () => {
    expect(linhas[0]).toMatchObject({ item: 1, precoSemIpi: 59.08, ipiUnitario: 1.92, total: 549 });
    expect(linhas[24]).toMatchObject({ precoSemIpi: 1450.85, ipiUnitario: 47.15, total: 34454 });
  });
  it("nome do arquivo", () => {
    expect(nomeArquivo(BRASIL_INFRA)).toBe("PROPOSTA - CONSTRUTORA BRASIL INFRAESTRUTURA LTDA - 2 - 22.10.2026.pdf");
  });
});

describe.skipIf(!temPdftotext())("PDF gerado", () => {
  it("modelo completo traz os mesmos valores do PDF original e nenhuma coluna de custo", async () => {
    const pdf = await gerarPdfProposta(BRASIL_INFRA);
    const dir = mkdtempSync(join(tmpdir(), "proposta-"));
    const arq = join(dir, "p.pdf");
    writeFileSync(arq, pdf);
    const info = execFileSync("pdfinfo", [arq]).toString();
    expect(info).toMatch(/Page size:\s+841\.\d+ x 595\.\d+/); // A4 paisagem
    const t = execFileSync("pdftotext", ["-layout", arq, "-"]).toString();
    for (const esperado of [
      "PROPOSTA Nº:",
      "22/10/26",
      "V E GOMES ARAUJO LTDA",
      "13.551.216-6",
      "Victor Monteiro",
      "vendas3@mtsaneamento.com.br",
      "CONSUMO",
      "Construtora Brasil Infraestrutura LTDA",
      "26.475.981/0001-17",
      "59,08",
      "1,92",
      "61,00",
      "549,00",
      "1.450,85",
      "47,15",
      "34.454,00",
      "R$ 61.040,00",
      "Condições de Pagamento:",
      "boleto 30 dias (sujeito a análise de crédito);",
      "Frete:",
      "CIF, posto obra, descarga por conta do cliente;",
      "05 dias da emissão da proposta.",
    ]) {
      expect(t, `faltou "${esperado}"`).toContain(esperado);
    }
    expect(t).not.toMatch(/CUSTO|MARGEM/i);
  }, 30000);

  it("modelo simples (Marco) também fecha o total", async () => {
    const pdf = await gerarPdfProposta({ ...BRASIL_INFRA, modelo: "MT_SIMPLES", numero: 2207, vendedor: { nome: "Marco Antônio", celular: "(65) 99938-4628", email: "marco@mtsaneamento.com.br" } });
    const dir = mkdtempSync(join(tmpdir(), "proposta-"));
    const arq = join(dir, "p.pdf");
    writeFileSync(arq, pdf);
    const t = execFileSync("pdftotext", ["-layout", arq, "-"]).toString();
    for (const esperado of ["PROPOSTA COMERCIAL", "2.207", "MARCO ANTÔNIO", "R$ 61.040,00", "P. UNIT + IPI", "SUB-TOTAL"]) {
      expect(t, `faltou "${esperado}"`).toContain(esperado);
    }
  }, 30000);
});
