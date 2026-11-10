import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { gerarExcelRelatorio } from "@/lib/relatorios/excel";
import { formatarValor, montarRelatorio, nomeArquivo, type Coluna } from "@/lib/relatorios/modelo";
import { gerarPdfRelatorio } from "@/lib/relatorios/pdf";

const colunas: Coluna[] = [
  { chave: "codigo", rotulo: "Código", tipo: "texto", peso: 8 },
  { chave: "saldo", rotulo: "Saldo", tipo: "qtd", peso: 6, somar: true },
  { chave: "valor", rotulo: "Valor", tipo: "moeda", peso: 10, somar: true },
];
const linhas = [
  { cat: "TUBOS", codigo: "A", saldo: 1.5, valor: 0.1 },
  { cat: "CONEXÕES", codigo: "B", saldo: 2, valor: 0.2 },
  { cat: "TUBOS", codigo: "C", saldo: 3, valor: 1234.56 },
];
const base = { titulo: "Teste", filtros: ["Filtro X"], colunas, geradoEm: new Date("2026-11-10T15:00:00Z"), geradoPor: "Victor", arquivo: "Teste 10.11.2026" };

describe("relatórios", () => {
  it("agrupa na ordem, soma subtotais e total sem erro de centavos", () => {
    const r = montarRelatorio(base, linhas, { agruparPor: "cat" });
    expect(r.grupos.map((g) => g.titulo)).toEqual(["TUBOS", "CONEXÕES"]);
    expect(r.grupos[0]!.subtotal).toEqual({ saldo: 4.5, valor: 1234.66 });
    expect(r.total).toEqual({ saldo: 6.5, valor: 1234.86 });
  });

  it("formata no padrão brasileiro", () => {
    expect(formatarValor(1234.5, "moeda")).toBe("R$ 1.234,50");
    expect(formatarValor(1.25, "qtd")).toBe("1,25");
    expect(formatarValor("2026-11-10", "data")).toBe("10/11/2026");
    expect(nomeArquivo("Estoque por categoria", new Date("2026-11-10T03:30:00Z"))).toBe("Estoque por categoria 09.11.2026");
  });

  it("Excel tem números de verdade e o total geral", async () => {
    const r = montarRelatorio(base, linhas, { agruparPor: "cat" });
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load((await gerarExcelRelatorio(r)) as unknown as ArrayBuffer);
    const ws = wb.worksheets[0]!;
    const valores: unknown[][] = [];
    ws.eachRow((row) => valores.push((row.values as unknown[]).slice(1)));
    const total = valores.find((v) => v[0] === "TOTAL GERAL")!;
    expect(total).toEqual(["TOTAL GERAL", 6.5, 1234.86]);
    expect(valores.find((v) => v[0] === "C")).toEqual(["C", 3, 1234.56]);
    expect(ws.getColumn(3).numFmt).toContain("R$");
  });

  it("PDF paisagem com o total", async () => {
    const r = montarRelatorio(base, linhas, { agruparPor: "cat" });
    const pdf = await gerarPdfRelatorio(r);
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    let texto = "";
    try {
      const d = mkdtempSync(join(tmpdir(), "rel-"));
      writeFileSync(join(d, "r.pdf"), pdf);
      texto = execFileSync("pdftotext", ["-layout", join(d, "r.pdf"), "-"]).toString();
    } catch {
      return; // sem pdftotext na máquina: só confere o cabeçalho
    }
    expect(texto).toContain("TOTAL GERAL");
    expect(texto).toContain("R$ 1.234,86");
    expect(texto).toContain("Subtotal TUBOS");
    expect(texto).toContain("Página 1 de 1");
  });
});

describe("subtotal sem valores", () => {
  it("fica em branco quando nenhuma linha tem valor", () => {
    const r = montarRelatorio(base, [{ cat: "X", codigo: "A", saldo: 1, valor: null }], { agruparPor: "cat" });
    expect(r.grupos[0]!.subtotal).toEqual({ saldo: 1, valor: null });
  });
});
