/** Excel dos relatórios: números como números (soma/filtro funcionam no Excel), cabeçalho congelado e filtro automático. */
import ExcelJS from "exceljs";
import { dataHoraCuiaba, type Coluna, type Linha, type Relatorio } from "./modelo";

const FORMATO: Record<Coluna["tipo"], string | undefined> = {
  texto: undefined,
  data: "dd/mm/yyyy",
  qtd: "#,##0.###",
  inteiro: "#,##0",
  moeda: '"R$" #,##0.00',
  percentual: "0.0%",
};

function celula(v: Linha[string], c: Coluna): ExcelJS.CellValue {
  if (v === null || v === undefined) return null;
  if (c.tipo === "data" && typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)) {
    const [a, m, d] = v.slice(0, 10).split("-").map(Number);
    return new Date(Date.UTC(a!, m! - 1, d!));
  }
  return v;
}

export async function gerarExcelRelatorio(r: Relatorio): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Sistema MT Saneamento";
  wb.created = r.geradoEm;
  const ws = wb.addWorksheet(r.titulo.slice(0, 31), { pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  const ncol = r.colunas.length;

  ws.addRow([r.titulo]).font = { bold: true, size: 14 };
  ws.addRow([[...r.filtros, `Gerado em ${dataHoraCuiaba(r.geradoEm)} por ${r.geradoPor}`].join(" · ")]).font = { color: { argb: "FF555555" } };
  ws.addRow([]);
  const cab = ws.addRow(r.colunas.map((c) => c.rotulo));
  cab.font = { bold: true, color: { argb: "FFFFFFFF" } };
  cab.eachCell((cel) => (cel.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF3B3737" } }));
  const linhaCab = cab.number;

  r.colunas.forEach((c, i) => {
    const col = ws.getColumn(i + 1);
    col.width = Math.max(8, Math.min(60, c.peso * 4));
    if (FORMATO[c.tipo]) col.numFmt = FORMATO[c.tipo]!;
  });

  const destacar = (row: ExcelJS.Row, cor: string) => {
    row.font = { bold: true };
    for (let i = 1; i <= ncol; i++) row.getCell(i).fill = { type: "pattern", pattern: "solid", fgColor: { argb: cor } };
  };

  for (const g of r.grupos) {
    if (g.titulo) destacar(ws.addRow([g.titulo]), "FFF1F1F1");
    for (const l of g.linhas) ws.addRow(r.colunas.map((c) => celula(l[c.chave] ?? null, c)));
    if (g.titulo && g.subtotal) {
      destacar(
        ws.addRow(r.colunas.map((c, i) => (i === 0 ? `Subtotal ${g.titulo}` : celula(g.subtotal![c.chave] ?? null, c)))),
        "FFFFFFFF",
      );
    }
  }
  if (r.total) {
    const t = ws.addRow(r.colunas.map((c, i) => (i === 0 ? "TOTAL GERAL" : celula(r.total![c.chave] ?? null, c))));
    destacar(t, "FFDDDDDD");
  }
  for (const n of r.notas ?? []) ws.addRow([n]).font = { italic: true, color: { argb: "FF555555" } };

  ws.views = [{ state: "frozen", ySplit: linhaCab }];
  ws.autoFilter = { from: { row: linhaCab, column: 1 }, to: { row: linhaCab, column: ncol } };
  return Buffer.from(await wb.xlsx.writeBuffer());
}
