import { NextResponse, type NextRequest } from "next/server";
import { SITUACOES, TIPOS, ehSituacao, ehTipo } from "@/lib/prospeccao";
import { obterSessao } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const dynamic = "force-dynamic";

/**
 * Planilha (CSV, abre no Excel) das empresas da prospecção que têm WhatsApp, para um agente oferecer o catálogo
 * (Victor, 11/12/2026). Mesmos filtros da tela; fica de fora quem está "sem interesse" ou saiu da lista.
 */
export async function GET(req: NextRequest) {
  const s = await obterSessao();
  if (!s?.ativo || !["admin", "gerente", "vendas"].includes(s.papel)) return new NextResponse("Sem acesso", { status: 403 });
  const sp = req.nextUrl.searchParams;
  const supabase = await clienteServidor();
  let c = supabase
    .from("prospeccao")
    .select("nome, tipo, cnpj, uf, cidade, whatsapp, email, situacao, prioridade, compras_valor, ultima_compra")
    .not("whatsapp", "is", null)
    .neq("situacao", "SEM_INTERESSE")
    .is("descadastrado_em", null)
    .order("prioridade")
    .order("uf")
    .order("nome")
    .limit(5000);
  const tipo = sp.get("tipo") ?? "";
  const uf = (sp.get("uf") ?? "").toUpperCase().slice(0, 2);
  const sit = sp.get("sit") ?? "";
  const q = (sp.get("q") ?? "").trim().slice(0, 80).replace(/[%,()]/g, " ");
  if (ehTipo(tipo)) c = c.eq("tipo", tipo);
  if (uf) c = c.eq("uf", uf);
  if (ehSituacao(sit)) c = c.eq("situacao", sit);
  if (q) c = c.or(`nome.ilike.%${q}%,cidade.ilike.%${q}%,produtos.ilike.%${q}%`);
  const { data, error } = await c;
  if (error) return new NextResponse("Erro ao gerar a planilha", { status: 500 });

  const cel = (v: unknown) => {
    const t = String(v ?? "").replace(/[\r\n]+/g, " ");
    return /[;"]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const linhas = [
    ["Prioridade", "Empresa", "Tipo", "CNPJ", "UF", "Cidade", "WhatsApp", "Link WhatsApp", "E-mail", "Situação", "Obras/compras (R$)", "Última"].join(";"),
    ...(data ?? []).map((p) =>
      [
        p.prioridade,
        p.nome,
        TIPOS[p.tipo as keyof typeof TIPOS] ?? p.tipo,
        p.cnpj,
        p.uf,
        p.cidade,
        `+${p.whatsapp}`,
        `https://wa.me/${p.whatsapp}`,
        p.email,
        SITUACOES[p.situacao as keyof typeof SITUACOES] ?? p.situacao,
        p.compras_valor ? Math.round(Number(p.compras_valor)) : "",
        p.ultima_compra ? p.ultima_compra.split("-").reverse().join("/") : "",
      ]
        .map(cel)
        .join(";"),
    ),
  ];
  return new NextResponse("﻿" + linhas.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="prospeccao-whatsapp.csv"`,
    },
  });
}
