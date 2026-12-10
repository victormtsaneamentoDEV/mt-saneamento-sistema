import JSZip from "jszip";
import { NextResponse } from "next/server";
import { GRUPOS, TIPOS_DOCUMENTO, ehChaveDocumento, hojeCuiaba, nomeNoPacote, situacaoDocumento } from "@/lib/documentos";
import { obterSessao } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Pacote de habilitação: zip com todos os documentos VÁLIDOS (sem validade ou validade ≥ hoje), separados por grupo,
 * e um "LEIA-ME.txt" com a lista, as validades e o que está vencido/faltando.
 */
export async function GET() {
  const s = await obterSessao();
  if (!s?.ativo || !["admin", "gerente", "vendas", "financeiro"].includes(s.papel)) return new NextResponse("Sem acesso", { status: 403 });
  const supabase = await clienteServidor();
  const { data } = await supabase.from("documentos_empresa").select("id, tipo, nome, validade, arquivo, arquivo_nome").order("tipo").order("nome");
  const hoje = hojeCuiaba();
  const docs = data ?? [];
  const zip = new JSZip();
  const lista: string[] = [];
  const fora: string[] = [];
  let n = 0;
  for (const d of docs) {
    const sit = situacaoDocumento(d.validade, hoje);
    const grupo = ehChaveDocumento(d.tipo) ? GRUPOS[TIPOS_DOCUMENTO[d.tipo].grupo] : "Outros";
    const val = d.validade ? d.validade.split("-").reverse().join("/") : "sem validade";
    if (sit === "vencido") {
      fora.push(`VENCIDO: ${d.nome} (venceu em ${val})`);
      continue;
    }
    if (!d.arquivo) {
      fora.push(`SEM ARQUIVO: ${d.nome}`);
      continue;
    }
    const { data: blob } = await supabase.storage.from("documentos-empresa").download(d.arquivo);
    if (!blob) {
      fora.push(`NÃO BAIXOU: ${d.nome}`);
      continue;
    }
    n += 1;
    const ext = (d.arquivo.split(".").pop() || "pdf").toLowerCase();
    zip.file(nomeNoPacote(grupo, d.nome, d.validade, ext, n), await blob.arrayBuffer());
    lista.push(`${grupo} — ${d.nome} (${val}${sit === "vencendo" ? ", VENCE EM BREVE" : ""})`);
  }
  const tem = new Set(docs.map((d) => d.tipo));
  const faltam = Object.entries(TIPOS_DOCUMENTO)
    .filter(([k, t]) => !tem.has(k) && k !== "outro" && t.grupo !== "CADASTRO" && !["procuracao", "licenca_ambiental", "registro_crea"].includes(k))
    .map(([, t]) => `NÃO CADASTRADO: ${t.nome}`);
  const leia = [
    `MT SANEAMENTO — PACOTE DE HABILITAÇÃO (gerado em ${hoje.split("-").reverse().join("/")})`,
    "",
    `${n} documento(s) válido(s) neste pacote:`,
    ...lista.map((l) => `  - ${l}`),
    "",
    fora.length || faltam.length ? "ATENÇÃO — fora do pacote:" : "Nada vencido ou faltando no cadastro.",
    ...[...fora, ...faltam].map((l) => `  - ${l}`),
    "",
    "Confira sempre a lista do edital: cada órgão pode pedir documentos a mais (declarações no modelo dele, amostras, etc.).",
  ].join("\r\n");
  zip.file("LEIA-ME.txt", leia);
  const conteudo = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
  return new NextResponse(Buffer.from(conteudo), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="MT-Saneamento-habilitacao-${hoje}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
