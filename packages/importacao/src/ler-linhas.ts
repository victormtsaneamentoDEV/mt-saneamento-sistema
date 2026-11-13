import ExcelJS from "exceljs";

function valor(v: ExcelJS.CellValue): unknown {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v;
  if (typeof v === "object") {
    if ("result" in v) return valor(v.result as ExcelJS.CellValue);
    if ("richText" in v) return v.richText.map((t) => t.text).join("");
    if ("text" in v) return v.text;
    if ("error" in v) return null;
  }
  return v;
}

/** Todas as linhas de uma aba como matriz (coluna A = índice 0). Para no fim dos dados. */
export function linhasDaAba(ws: ExcelJS.Worksheet, maxLinhas = 50000): unknown[][] {
  const linhas: unknown[][] = [];
  ws.eachRow({ includeEmpty: true }, (row, n) => {
    if (n > maxLinhas) return;
    const l: unknown[] = [];
    row.eachCell({ includeEmpty: false }, (c, col) => {
      l[col - 1] = valor(c.value);
    });
    linhas[n - 1] = l;
  });
  return Array.from(linhas, (l) => l ?? []);
}

/** Abre um .xlsx (caminho ou conteúdo) e devolve as linhas da aba pedida (ou da primeira). */
export async function lerLinhasXlsx(fonte: string | ArrayBuffer | Buffer, aba?: string): Promise<unknown[][]> {
  const wb = new ExcelJS.Workbook();
  if (typeof fonte === "string") await wb.xlsx.readFile(fonte);
  else await wb.xlsx.load(fonte as ArrayBuffer);
  const ws = aba ? wb.getWorksheet(aba) : wb.worksheets[0];
  if (!ws) throw new Error(aba ? `Aba "${aba}" não encontrada.` : "Planilha vazia.");
  return linhasDaAba(ws);
}

/** Todas as abas de um .xlsx (nome + linhas), na ordem do arquivo. */
export async function lerAbasXlsx(fonte: ArrayBuffer | Buffer): Promise<Array<{ nome: string; linhas: unknown[][] }>> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(fonte as ArrayBuffer);
  return wb.worksheets.filter((ws) => ws.state !== "hidden").map((ws) => ({ nome: ws.name, linhas: linhasDaAba(ws) }));
}
