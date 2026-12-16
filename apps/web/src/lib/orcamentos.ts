import "server-only";
import { clienteServidor } from "./supabase/servidor";
import type { Database } from "./supabase/tipos-banco";
import { numeroExibido } from "@mt-saneamento/regras";
import type { DadosProposta } from "./proposta/dados";

export type Orcamento = Database["public"]["Tables"]["orcamentos"]["Row"];
export type ItemOrcamento = Database["public"]["Tables"]["orcamento_itens"]["Row"];
export type StatusOrcamento = Database["public"]["Enums"]["status_orcamento"];

export const NOME_STATUS: Record<StatusOrcamento, string> = {
  RASCUNHO: "Rascunho",
  ENVIADO: "Enviado",
  APROVADO: "Aprovado",
  PERDIDO: "Perdido",
  CANCELADO: "Cancelado",
};

export const COR_STATUS: Record<StatusOrcamento, string> = {
  RASCUNHO: "bg-neutro-fundo text-neutro",
  ENVIADO: "bg-superficie-2 text-marca",
  APROVADO: "bg-ok-fundo text-ok",
  PERDIDO: "bg-perigo-fundo text-perigo",
  CANCELADO: "bg-neutro-fundo text-neutro",
};

export interface Vendedor {
  id: string;
  nome: string;
  celular: string;
  email: string;
}

export async function carregarOrcamento(id: number) {
  const supabase = await clienteServidor();
  const [{ data: orc }, { data: itens }] = await Promise.all([
    supabase.from("orcamentos").select("*").eq("id", id).maybeSingle(),
    supabase.from("orcamento_itens").select("*").eq("orcamento_id", id).order("ordem"),
  ]);
  if (!orc) return null;
  const [{ data: perfil }, { data: versoes }] = await Promise.all([
    supabase.from("perfis").select("id, nome, email, celular, proposta_nome, proposta_celular, proposta_email").eq("id", orc.vendedor_id).maybeSingle(),
    supabase.from("orcamentos").select("id, versao, atual, status, emitido_em").eq("raiz_id", orc.raiz_id ?? orc.id).order("versao", { ascending: false }),
  ]);
  // Perfis de outros vendedores não são visíveis (RLS); para eles usamos a lista pública de nomes.
  let vendedor: Vendedor;
  if (perfil) {
    vendedor = {
      id: perfil.id,
      nome: perfil.proposta_nome ?? perfil.nome,
      celular: perfil.proposta_celular ?? perfil.celular ?? "",
      email: perfil.proposta_email ?? perfil.email ?? "",
    };
  } else {
    const { data: dv } = await supabase.rpc("dados_vendedor_proposta", { vendedor: orc.vendedor_id });
    const v = dv?.[0];
    vendedor = {
      id: orc.vendedor_id,
      nome: v?.nome ?? "—",
      celular: v?.celular ?? "",
      email: v?.email ?? "",
    };
  }
  // Representante (Victor, 10/12/2026): proposta feita para um representante sai com os dados dele no lugar do vendedor.
  const { data: representantes } = await supabase.from("representantes").select("id, nome, celular, email, ativo").order("nome");
  const rep = orc.representante_id ? representantes?.find((r) => r.id === orc.representante_id) : undefined;
  if (rep) vendedor = { id: vendedor.id, nome: rep.nome, celular: rep.celular ?? "", email: rep.email ?? "" };
  return { orc, itens: itens ?? [], vendedor, versoes: versoes ?? [], representantes: representantes ?? [] };
}

export function montarDadosProposta(orc: Orcamento, itens: ItemOrcamento[], vendedor: Vendedor): DadosProposta {
  const doc = orc.cliente_documento ?? "";
  const docFmt =
    doc.length === 14
      ? doc.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5")
      : doc.length === 11
        ? doc.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4")
        : doc;
  return {
    numero: orc.numero,
    versao: orc.versao,
    numeroExibido: numeroExibido(orc.numero, orc.numero_proposta),
    emitidoEm: orc.emitido_em,
    vendedor: { nome: vendedor.nome, celular: vendedor.celular, email: vendedor.email },
    finalidade: orc.finalidade,
    cliente: {
      nome: orc.cliente_nome ?? "",
      documento: docFmt,
      ie: orc.cliente_ie ?? "",
      entregaLocal: orc.entrega_local ?? orc.entrega_cidade ?? "",
      obra: orc.obra ?? "",
      endereco: orc.entrega_endereco ?? "",
      cidade: orc.entrega_cidade ?? "",
      uf: orc.entrega_uf ?? "",
      contato: orc.contato ?? "",
      telefone: orc.telefone ?? "",
      celular: orc.celular ?? "",
      email: orc.email ?? "",
    },
    itens: itens.map((i) => ({
      descricao: i.descricao,
      material: i.material,
      aplicacao: i.aplicacao,
      quantidade: Number(i.quantidade),
      unidade: i.unidade,
      // "Esconder IPI" (Victor, 16/12/2026): o PDF mostra o item sem IPI; o preço não muda.
      aliquotaIpi: i.esconder_ipi ? 0 : Number(i.aliquota_ipi),
      precoComIpi: Number(i.preco_com_ipi),
      entrega: i.entrega ?? (i.prazo_entrega_dias === null ? null : String(i.prazo_entrega_dias)),
    })),
    prazoEntrega: orc.prazo_entrega,
    condicaoPagamento: orc.condicao_pagamento,
    frete: orc.frete,
    impostos: orc.impostos,
    validadeDias: orc.validade_dias,
  };
}
