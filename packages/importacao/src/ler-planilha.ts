import ExcelJS from "exceljs";
import type { Linha, PlanilhaEstoque } from "./tipos";

function valorCelula(v: ExcelJS.CellValue): unknown {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v;
  if (typeof v === "object") {
    if ("result" in v) return valorCelula(v.result as ExcelJS.CellValue); // fórmula
    if ("richText" in v) return v.richText.map((t) => t.text).join("");
    if ("text" in v) return v.text; // hiperlink
    if ("error" in v) return null;
  }
  return v;
}

/** Lê uma aba como lista de objetos usando a 1ª linha como cabeçalho. */
export function lerAba(ws: ExcelJS.Worksheet | undefined): Linha[] {
  if (!ws) return [];
  // Cabeçalho repetido (ex.: duas colunas "valor" no Painel) vira "valor", "valor_2"…
  const cab: string[] = [];
  const vistos = new Map<string, number>();
  ws.getRow(1).eachCell({ includeEmpty: true }, (c, col) => {
    const nome = String(valorCelula(c.value) ?? "").trim();
    if (!nome) return;
    const n = (vistos.get(nome) ?? 0) + 1;
    vistos.set(nome, n);
    cab[col] = n === 1 ? nome : `${nome}_${n}`;
  });
  const linhas: Linha[] = [];
  ws.eachRow({ includeEmpty: false }, (row, n) => {
    if (n === 1) return;
    const obj: Linha = {};
    let algum = false;
    row.eachCell({ includeEmpty: false }, (c, col) => {
      const nome = cab[col];
      if (!nome) return;
      const v = valorCelula(c.value);
      if (v !== null && v !== "") algum = true;
      obj[nome] = v;
    });
    if (algum) linhas.push(obj);
  });
  return linhas;
}

export async function lerPlanilhaEstoque(caminho: string): Promise<PlanilhaEstoque> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(caminho);
  const aba = (nome: string) => lerAba(wb.getWorksheet(nome));
  const faltando = ["Produtos", "Estoque_Inicial_Marca", "Movimentacoes"].filter((n) => !wb.getWorksheet(n));
  if (faltando.length) throw new Error(`Abas não encontradas na planilha: ${faltando.join(", ")}`);
  return {
    Produtos: aba("Produtos"),
    Estoque_Inicial_Marca: aba("Estoque_Inicial_Marca"),
    Movimentacoes: aba("Movimentacoes"),
    Marcas: aba("Marcas"),
    Painel: aba("Painel"),
  };
}
