import { NextResponse, type NextRequest } from "next/server";
import { gerarDadosRelatorio, podeRelatorio, RELATORIOS, type Parametros, type TipoRelatorio } from "@/lib/relatorios/dados";
import { gerarExcelRelatorio } from "@/lib/relatorios/excel";
import { gerarPdfRelatorio } from "@/lib/relatorios/pdf";
import { obterSessao } from "@/lib/sessao";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const inteiroOuNull = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : null);

/** /mais/relatorios/<tipo>?formato=pdf|xlsx&categoria=&comSaldo=1&de=AAAA-MM-DD&ate=&tipoMov=ENTRADAS|SAIDAS&inventario= */
export async function GET(req: NextRequest, { params }: { params: Promise<{ tipo: string }> }) {
  const s = await obterSessao();
  if (!s || !s.ativo) return new NextResponse("Acesso negado", { status: 403 });
  const tipo = (await params).tipo as TipoRelatorio;
  if (!RELATORIOS.some((r) => r.tipo === tipo)) return new NextResponse("Relatório não encontrado", { status: 404 });
  if (!podeRelatorio(tipo, s.papel)) return new NextResponse("Seu papel não tem acesso a este relatório", { status: 403 });
  const q = req.nextUrl.searchParams;
  const formato = q.get("formato") === "xlsx" ? "xlsx" : "pdf";
  const p: Parametros = {
    categoria: inteiroOuNull(q.get("categoria")),
    comSaldo: q.get("comSaldo") === "1",
    de: q.get("de") ?? undefined,
    ate: q.get("ate") ?? undefined,
    tipoMov: q.get("tipoMov") ?? undefined,
    inventario: inteiroOuNull(q.get("inventario")),
  };
  try {
    const r = await gerarDadosRelatorio(tipo, p, { papel: s.papel, nome: s.nome });
    const arquivo = formato === "pdf" ? await gerarPdfRelatorio(r) : await gerarExcelRelatorio(r);
    const nome = `${r.arquivo}.${formato}`;
    const ascii = nome.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\x20-\x7e]/g, "_");
    return new NextResponse(new Uint8Array(arquivo), {
      headers: {
        "Content-Type": formato === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `${formato === "pdf" ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(nome)}`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    const msg = (e as Error).message;
    if (/não encontrado|^Escolha/.test(msg)) return new NextResponse(msg, { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    console.error("Falha no relatório", tipo, e);
    return new NextResponse(`Não foi possível gerar o relatório: ${(e as Error).message}`, {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
