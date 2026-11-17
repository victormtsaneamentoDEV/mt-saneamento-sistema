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
    expect(info).toMatch(/Page size:\s+595\.\d+ x 841\.\d+/); // A4 em pé (desde 11/11/2026)
    const t = execFileSync("pdftotext", ["-layout", arq, "-"]).toString();
    for (const esperado of [
      "PROPOSTA Nº:",
      "22/10/26",
      "V E GOMES ARAUJO LTDA",
      "13.551.216-6",
      "VICTOR MONTEIRO",
      "vendas3@mtsaneamento.com.br",
      "CONSUMO",
      "Construtora Brasil Infraestrutura", // em maiúsculas o "LTDA" desce para a linha de baixo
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
      // O PDF sai todo em maiúsculas (menos e-mail): compara já em maiúsculas.
      const e = esperado.includes("@") ? esperado : esperado.toLocaleUpperCase("pt-BR");
      expect(t, `faltou "${e}"`).toContain(e);
    }
    expect(t).not.toMatch(/CUSTO|MARGEM/i);
  }, 30000);

  it("vendedor muda pelo login; entrega IMEDIATO e IPI zero aparecem como no modelo", async () => {
    const pdf = await gerarPdfProposta({
      ...BRASIL_INFRA,
      numero: 2174,
      numeroExibido: "2.174",
      vendedor: { nome: "Marco Antônio", celular: "(65) 99938-4628", email: "marco@mtsaneamento.com.br" },
      cliente: { ...BRASIL_INFRA.cliente, obra: "ETA PETRÓPOLIS", celular: "(81) 99999-0000" },
      itens: [{ ...BRASIL_INFRA.itens[0]!, aliquotaIpi: 0, entrega: "IMEDIATO", material: "FF" }],
    });
    const dir = mkdtempSync(join(tmpdir(), "proposta-"));
    const arq = join(dir, "p.pdf");
    writeFileSync(arq, pdf);
    const t = execFileSync("pdftotext", ["-layout", arq, "-"]).toString();
    // PDF em maiúsculas (menos e-mail).
    for (const esperado of ["2.174", "MARCO ANTÔNIO", "marco@mtsaneamento.com.br", "OBRA:", "ETA PETRÓPOLIS", "TELEFONE:", "(21)9981-7618", "CELULAR:", "(81) 99999-0000", "IMEDIATO", "FF"]) {
      expect(t, `faltou "${esperado}"`).toContain(esperado);
    }
  }, 30000);
});
