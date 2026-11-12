"use server";

import Anthropic from "@anthropic-ai/sdk";
import { lerConfigIa } from "@/lib/ia/opcoes";
import { lerPedido, type Anexo, type ItemProposto } from "@/lib/ia/orcamentista";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { buscarItensOrcamento, previaTuboFabricado } from "./acoes";

/** Item do rascunho da IA, já conferido no servidor. */
export interface ItemRascunho extends ItemProposto {
  id: number;
  /** Unidade do item escolhido (UN/M), para mostrar a quantidade certa. */
  unidade: string;
  /** Pode ser adicionado (chave que a busca devolveu de verdade, ou tubo que o cálculo aceitou). */
  valido: boolean;
}

const TIPOS: Record<string, Anexo["tipo"]> = {
  "application/pdf": "application/pdf",
  "image/png": "image/png",
  "image/jpeg": "image/jpeg",
  "image/webp": "image/webp",
};
const MAX_ARQUIVO = 6 * 1024 * 1024;

/**
 * "Montar com IA": lê o pedido do cliente e devolve um rascunho de itens para o vendedor escolher.
 * Não grava nada no orçamento (quem adiciona é o vendedor, pelos botões de sempre).
 */
export async function lerPedidoComIa(
  orcamentoId: number,
  fd: FormData,
): Promise<{ erro?: string; itens?: ItemRascunho[]; resumo?: string }> {
  const s = await exigirSessaoAtiva();
  if (!["admin", "gerente", "vendas"].includes(s.papel)) return { erro: "Só Vendas, Gerente e Admin usam a IA no orçamento." };
  const supabase = await clienteServidor();
  const { data: orc } = await supabase
    .from("orcamentos")
    .select("id, modalidade_custo, atual, status, vendedor_id")
    .eq("id", orcamentoId)
    .maybeSingle();
  if (!orc || !orc.atual || !["RASCUNHO", "ENVIADO"].includes(orc.status))
    return { erro: "Este orçamento não pode mais ser alterado." };
  if (s.papel === "vendas" && orc.vendedor_id !== s.usuarioId)
    return { erro: "Só quem fez o orçamento (ou Gerente/Admin) pode alterá-lo." };

  const texto = String(fd.get("texto") ?? "").slice(0, 20000);
  const arquivo = fd.get("arquivo");
  let anexo: Anexo | null = null;
  if (arquivo instanceof File && arquivo.size > 0) {
    const tipo = TIPOS[arquivo.type];
    if (!tipo) return { erro: "Arquivo: envie PDF ou foto (PNG, JPG, WEBP)." };
    if (arquivo.size > MAX_ARQUIVO) return { erro: "Arquivo muito grande (máximo 6 MB)." };
    anexo = { tipo, base64: Buffer.from(await arquivo.arrayBuffer()).toString("base64") };
  }
  if (!anexo && texto.trim().length < 5) return { erro: "Cole o pedido do cliente ou anexe o arquivo." };

  const { data: cfgs } = await supabase.from("configuracoes").select("chave, valor").in("chave", ["ia_modelo", "ia_esforco"]);
  const cfgMap = new Map((cfgs ?? []).map((c) => [c.chave, c.valor]));
  const cfg = lerConfigIa(cfgMap.get("ia_modelo"), cfgMap.get("ia_esforco"));

  const unidades = new Map<string, string>();
  const tubosOk = new Set<string>();
  const chaveTubo = (t: { dn: number; extremidades: string; comprimento_mm: number; aba: boolean; pn: number; aplicacao?: string }) =>
    `${t.dn}|${t.extremidades}|${t.comprimento_mm}|${t.aba}|${t.pn}`;

  try {
    const r = await lerPedido(texto, anexo, {
      buscarItens: async (termo) => {
        const ops = await buscarItensOrcamento(termo, orc.modalidade_custo as "CIF" | "FOB");
        ops.forEach((o) => unidades.set(o.chave, o.unidade));
        return ops.map((o) => ({ chave: o.chave, descricao: o.descricao, unidade: o.unidade, detalhe: o.detalhe }));
      },
      calcularTubo: async (t) => {
        const p = await previaTuboFabricado({
          orcamentoId,
          dn: t.dn,
          extremidades: t.extremidades,
          aba: t.aba,
          pn: t.pn,
          comprimentoMm: t.comprimento_mm,
          aplicacao: t.aplicacao,
        });
        if (!p.erro) tubosOk.add(chaveTubo(t));
        return p;
      },
    }, cfg);
    console.info("IA orçamento", { orcamentoId, usuario: s.usuarioId, itens: r.itens.length, ...r.uso });
    const itens: ItemRascunho[] = r.itens.map((i, k) => {
      const valido =
        i.tipo === "catalogo"
          ? !!i.chave && r.chavesValidas.has(i.chave)
          : i.tipo === "tubo_fabricado"
            ? !!i.tubo && tubosOk.has(chaveTubo(i.tubo))
            : false;
      return {
        ...i,
        id: k + 1,
        unidade: i.tipo === "catalogo" && i.chave ? (unidades.get(i.chave) ?? "UN") : "UN",
        valido,
        observacao: valido || i.tipo === "nao_encontrado" ? i.observacao : `${i.observacao} (não achei esse item na busca: adicione à mão)`.trim(),
      };
    });
    const ok = itens.filter((i) => i.valido).length;
    return { itens, resumo: `${ok} de ${itens.length} itens encontrados.` };
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return { erro: "A chave da IA (ANTHROPIC_API_KEY) é inválida." };
    if (e instanceof Anthropic.RateLimitError) return { erro: "A IA está ocupada (limite de uso). Tente de novo em 1 minuto." };
    if (e instanceof Anthropic.APIError) {
      console.error("IA orçamento: erro da API", e.status, e.message);
      return { erro: `A IA não respondeu (erro ${e.status ?? "de conexão"}). Tente de novo.` };
    }
    console.error("IA orçamento", e);
    return { erro: (e as Error).message || "Não consegui ler o pedido. Tente de novo." };
  }
}
