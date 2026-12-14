"use server";

import { revalidatePath } from "next/cache";
import { lerXmlNfe } from "@/lib/nfe";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";

const BUCKET = "notas-pedido";
const MAX = 10 * 1024 * 1024;
const ANEXA_NOTA = ["admin", "gerente", "vendas", "estoque", "logistica"];

/**
 * Anexa a nota fiscal ao pedido (Victor, 14/12/2026): XML obrigatório (o sistema lê nº, chave, valor, transportadora),
 * PDF da DANFE opcional. Preenche a NF e a transportadora do pedido.
 */
export async function anexarNota(fd: FormData): Promise<{ erro?: string; ok?: string; aviso?: string }> {
  const s = await exigirSessaoAtiva();
  if (!ANEXA_NOTA.includes(s.papel)) return { erro: "Só Logística, Estoque, Vendas, Gerente e Admin anexam a nota." };
  const pedidoId = Number(fd.get("pedido_id"));
  const xml = fd.get("xml");
  const pdf = fd.get("pdf");
  if (!pedidoId) return { erro: "Pedido inválido." };
  if (!(xml instanceof File) || xml.size === 0) return { erro: "Escolha o XML da nota." };
  if (!/\.xml$/i.test(xml.name)) return { erro: "O primeiro arquivo tem de ser o XML da nota (.xml)." };
  if (xml.size > MAX) return { erro: "XML muito grande." };
  const temPdf = pdf instanceof File && pdf.size > 0;
  if (temPdf && (!/\.pdf$/i.test(pdf.name) || pdf.size > MAX)) return { erro: "A DANFE tem de ser PDF de até 10 MB." };

  const texto = await xml.text();
  const d = lerXmlNfe(texto);
  if ("erro" in d) return { erro: d.erro };

  const supabase = await clienteServidor();
  const { data: ped } = await supabase.from("pedidos").select("id, numero, cliente_id").eq("id", pedidoId).maybeSingle();
  if (!ped) return { erro: "Pedido não encontrado." };

  const base = `${pedidoId}/${d.chave}`;
  const up1 = await supabase.storage.from(BUCKET).upload(`${base}.xml`, Buffer.from(texto, "utf8"), { contentType: "application/xml", upsert: true });
  if (up1.error) return { erro: "O XML não foi salvo. Tente de novo." };
  let pdfPath: string | null = null;
  if (temPdf) {
    const up2 = await supabase.storage
      .from(BUCKET)
      .upload(`${base}.pdf`, Buffer.from(await (pdf as File).arrayBuffer()), { contentType: "application/pdf", upsert: true });
    if (up2.error) return { erro: "A DANFE não foi salva. Tente de novo." };
    pdfPath = `${base}.pdf`;
  }

  const { error } = await supabase.rpc("registrar_nota_pedido", {
    ped: pedidoId,
    chave: d.chave,
    numero: d.numero,
    serie: d.serie ?? "",
    emitida_em: d.emitidaEm ?? (null as unknown as string),
    valor: d.valor ?? (null as unknown as number),
    transportadora: d.transportadora ?? "",
    destinatario_doc: d.destinatarioDoc ?? "",
    destinatario_nome: d.destinatarioNome ?? "",
    xml_path: `${base}.xml`,
    pdf_path: pdfPath ?? (null as unknown as string),
  });
  if (error) return { erro: error.message.replace(/^.*?ERROR:\s*/i, "") };

  // Confere o destinatário com o cadastro do cliente (só avisa).
  let aviso: string | undefined;
  if (ped.cliente_id && d.destinatarioDoc) {
    const { data: cli } = await supabase.from("clientes").select("documento").eq("id", ped.cliente_id).maybeSingle();
    const doc = (cli?.documento ?? "").replace(/\D/g, "");
    if (doc && doc !== d.destinatarioDoc) aviso = `Atenção: o CNPJ/CPF do destinatário da nota (${d.destinatarioDoc}) é diferente do cliente do pedido.`;
  }
  revalidatePath(`/pedidos/${pedidoId}`);
  return { ok: `Nota nº ${d.numero} anexada.`, aviso };
}

export async function removerNota(notaId: number): Promise<{ erro?: string; ok?: string }> {
  await exigirSessaoAtiva();
  const supabase = await clienteServidor();
  const { data: n } = await supabase.from("pedido_notas").select("pedido_id, xml_path, pdf_path").eq("id", notaId).maybeSingle();
  if (!n) return { erro: "Nota não encontrada." };
  const { error, count } = await supabase.from("pedido_notas").delete({ count: "exact" }).eq("id", notaId);
  if (error || !count) return { erro: "Só Logística, Gerente e Admin tiram a nota." };
  await supabase.storage.from(BUCKET).remove([n.xml_path, ...(n.pdf_path ? [n.pdf_path] : [])]);
  revalidatePath(`/pedidos/${n.pedido_id}`);
  return { ok: "Nota retirada do pedido (o nº continua no campo NF do pedido; apague lá se precisar)." };
}
