import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { gravaCustoECadastro, importaPlanilhaEstoque } from "@/lib/planilha-estoque";
import { obterSessao } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const dynamic = "force-dynamic";

/** Modelo para a contagem: um produto por marca (com o saldo de hoje) e a coluna "QUANTIDADE CONTADA" em branco. */
export async function GET() {
  const s = await obterSessao();
  if (!s?.ativo || !importaPlanilhaEstoque(s.papel)) return new NextResponse("Sem permissão.", { status: 403 });
  const comCusto = gravaCustoECadastro(s.papel);
  const supabase = await clienteServidor();
  const [{ data: produtos }, { data: saldos }, { data: marcas }] = await Promise.all([
    supabase
      .from("estoque_valorizado")
      .select("id, codigo, descricao, categoria, unidade, valor_unitario, ativo")
      .eq("ativo", true)
      .order("categoria")
      .order("descricao")
      .range(0, 9999),
    supabase.from("saldos_marca").select("produto_id, marca_id, saldo").range(0, 49999),
    supabase.from("marcas").select("id, nome, prioridade").eq("ativa", true),
  ]);
  const nome = new Map((marcas ?? []).map((m) => [m.id, m]));
  const porProduto = new Map<string, Array<{ marca: string; prio: number; saldo: number }>>();
  for (const x of saldos ?? []) {
    const m = nome.get(x.marca_id!);
    if (!m) continue;
    porProduto.set(x.produto_id!, [...(porProduto.get(x.produto_id!) ?? []), { marca: m.nome, prio: m.prioridade, saldo: Number(x.saldo ?? 0) }]);
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = "Sistema MT Saneamento";
  const ws = wb.addWorksheet("Contagem");
  const cols = ["CÓDIGO", "DESCRIÇÃO", "CATEGORIA", "UNIDADE", "MARCA", "SALDO NO SISTEMA", "QUANTIDADE CONTADA", ...(comCusto ? ["CUSTO COM IPI"] : [])];
  const cab = ws.addRow(cols);
  cab.font = { bold: true, color: { argb: "FFFFFFFF" } };
  cab.eachCell((c) => (c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF3B3737" } }));
  for (const p of produtos ?? []) {
    const ms = (porProduto.get(p.id!) ?? []).sort((a, b) => a.prio - b.prio);
    // Sem saldo em nenhuma marca: a marca fica em branco para quem contar preencher ("SEM MARCA" foi desativada).
    const linhas = ms.length ? ms : [{ marca: "", saldo: 0 }];
    for (const m of linhas) {
      ws.addRow([p.codigo, p.descricao, p.categoria, p.unidade, m.marca, m.saldo, null, ...(comCusto ? [p.valor_unitario === null ? null : Number(p.valor_unitario)] : [])]);
    }
  }
  [14, 48, 28, 9, 12, 12, 14, 14].forEach((w, i) => (ws.getColumn(i + 1).width = w));
  ws.getColumn(6).numFmt = "#,##0.###";
  ws.getColumn(7).numFmt = "#,##0.###";
  if (comCusto) ws.getColumn(8).numFmt = '"R$" #,##0.00';
  for (let r = 2; r <= ws.rowCount; r++) ws.getCell(r, 7).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF2CC" } };
  ws.views = [{ state: "frozen", ySplit: 1 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length } };

  const buf = await wb.xlsx.writeBuffer();
  const hoje = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba" }).replace(/\//g, "-");
  return new NextResponse(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="contagem-estoque-${hoje}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
