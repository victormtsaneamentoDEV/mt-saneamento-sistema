import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { obterSessao } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { Database } from "@/lib/supabase/tipos-banco";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Tabela = keyof Database["public"]["Tables"] | keyof Database["public"]["Views"];

/** Cópia de tudo (menos as tabelas de preço dos fornecedores, que já existem nas planilhas originais). */
const TABELAS: Array<{ nome: Tabela; aba: string; ordem: string }> = [
  { nome: "estoque_valorizado", aba: "Estoque (saldos)", ordem: "codigo" },
  { nome: "produtos", aba: "Produtos", ordem: "codigo" },
  { nome: "categorias", aba: "Categorias", ordem: "nome" },
  { nome: "marcas", aba: "Marcas", ordem: "id" },
  { nome: "custos", aba: "Custos", ordem: "criado_em" },
  { nome: "movimentos", aba: "Movimentos", ordem: "ocorrido_em" },
  { nome: "inventarios", aba: "Inventários", ordem: "id" },
  { nome: "inventario_contagens", aba: "Contagens", ordem: "inventario_id" },
  { nome: "clientes", aba: "Clientes", ordem: "razao_social" },
  { nome: "orcamentos", aba: "Orçamentos", ordem: "id" },
  { nome: "orcamento_itens", aba: "Itens de orçamento", ordem: "id" },
  { nome: "pedidos", aba: "Pedidos", ordem: "id" },
  { nome: "pedido_itens", aba: "Itens de pedido", ordem: "id" },
  { nome: "reservas", aba: "Reservas", ordem: "id" },
  { nome: "pedido_pagamentos", aba: "Pagamentos", ordem: "id" },
  { nome: "pedido_eventos", aba: "Histórico de pedidos", ordem: "id" },
  { nome: "tabelas_preco", aba: "Tabelas de preço (resumo)", ordem: "id" },
  { nome: "perfis", aba: "Usuários", ordem: "nome" },
  { nome: "configuracoes", aba: "Configurações", ordem: "chave" },
];

/** Exportação completa em Excel — só Admin (que enxerga todas as linhas). */
export async function GET() {
  const s = await obterSessao();
  if (!s?.ativo || s.papel !== "admin") return new NextResponse("Só o administrador baixa a cópia completa.", { status: 403 });
  const supabase = await clienteServidor();
  const wb = new ExcelJS.Workbook();
  wb.creator = "Sistema MT Saneamento";
  const resumo = wb.addWorksheet("Leia-me");
  const agora = new Date();
  resumo.addRow(["Cópia de segurança da MT Saneamento"]).font = { bold: true, size: 14 };
  resumo.addRow([`Gerada em ${agora.toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })} por ${s.nome}`]);
  resumo.addRow([]);
  resumo.addRow(["Aba", "Linhas"]).font = { bold: true };

  for (const t of TABELAS) {
    const linhas: Record<string, unknown>[] = [];
    for (let de = 0; ; de += 1000) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- tabelas variadas; só leitura
      const { data, error } = await (supabase.from(t.nome as any) as any).select("*").order(t.ordem).range(de, de + 999);
      if (error) return new NextResponse(`Erro ao ler ${t.aba}: ${error.message}`, { status: 500 });
      linhas.push(...((data ?? []) as Record<string, unknown>[]));
      if (!data || data.length < 1000) break;
    }
    const ws = wb.addWorksheet(t.aba.slice(0, 31));
    const colunas = linhas.length ? Object.keys(linhas[0]!) : [];
    ws.addRow(colunas).font = { bold: true };
    for (const l of linhas) ws.addRow(colunas.map((c) => (l[c] !== null && typeof l[c] === "object" ? JSON.stringify(l[c]) : (l[c] as ExcelJS.CellValue))));
    ws.views = [{ state: "frozen", ySplit: 1 }];
    resumo.addRow([t.aba, linhas.length]);
  }
  const dia = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", day: "2-digit", month: "2-digit", year: "numeric" }).format(agora).replace(/\//g, ".");
  const buf = Buffer.from(await wb.xlsx.writeBuffer());
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Backup MT Saneamento ${dia}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
