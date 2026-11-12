"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { lancaEstoque } from "@/lib/papeis";
import { ehTipoLancamento, erroQuantidade, exigeMotivo, lerQuantidade, tiraDaMarca, type TipoLancamento } from "@/lib/quantidade";
import { exigirSessaoAtiva } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { qtd } from "@/lib/formato";

export interface EstadoLancamento {
  erro?: string;
  /** Saída vai deixar a marca negativa: pede confirmação explícita. */
  confirmarNegativo?: string;
}

/** Traduz erros do banco para mensagens curtas. */
function mensagemBanco(msg: string): string {
  if (/row-level security|permission denied/i.test(msg)) return "Seu papel não permite este lançamento.";
  if (/fracionada/i.test(msg)) return "Produto em UN não aceita quantidade fracionada.";
  if (/motivo/i.test(msg)) return "Informe o motivo.";
  return msg.replace(/^.*?:\s*/, "") || "O lançamento não foi salvo. Tente de novo.";
}

const ROTULO: Record<TipoLancamento, string> = {
  ENTRADA: "Entrada",
  SAIDA: "Saída",
  AJUSTE_ENTRADA: "Ajuste (+)",
  AJUSTE_SAIDA: "Ajuste (−)",
  TRANSFERENCIA: "Transferência",
};

export async function lancar(_: EstadoLancamento, form: FormData): Promise<EstadoLancamento> {
  const s = await exigirSessaoAtiva();
  if (!lancaEstoque(s.papel)) return { erro: "Seu papel não permite lançar estoque." };

  const tipo = form.get("tipo");
  const produtoId = String(form.get("produto_id") ?? "");
  const codigo = String(form.get("codigo") ?? "");
  const marcaId = Number(form.get("marca_id"));
  const destinoId = Number(form.get("marca_destino_id"));
  const qtdTexto = String(form.get("quantidade") ?? "");
  const motivo = String(form.get("motivo") ?? "").trim();
  const documento = String(form.get("documento") ?? "").trim();
  const confirmado = form.get("confirmar_negativo") === "sim";

  if (!ehTipoLancamento(tipo)) return { erro: "Escolha o tipo de lançamento." };
  if (!produtoId || !marcaId) return { erro: "Escolha o produto e a marca." };

  const supabase = await clienteServidor();
  const { data: p } = await supabase.from("estoque_produtos").select("unidade, por_marca").eq("id", produtoId).maybeSingle();
  if (!p) return { erro: "Produto não encontrado." };
  const erroQ = erroQuantidade(qtdTexto, p.unidade ?? "UN");
  if (erroQ) return { erro: erroQ };
  const quantidade = lerQuantidade(qtdTexto)!;
  if (exigeMotivo(tipo) && !motivo) return { erro: "Informe o motivo." };
  if (tipo === "TRANSFERENCIA" && (!destinoId || destinoId === marcaId)) return { erro: "Escolha a marca de destino (diferente da origem)." };

  // Saldo negativo nunca é silencioso: precisa confirmar.
  if (tiraDaMarca(tipo) && !confirmado) {
    const { data: m } = await supabase.from("marcas").select("nome").eq("id", marcaId).single();
    const saldoMarca = Number(((p.por_marca ?? {}) as Record<string, number>)[m?.nome ?? ""] ?? 0);
    if (saldoMarca - quantidade < 0) {
      return {
        confirmarNegativo: `${m?.nome} tem ${qtd(saldoMarca)} ${p.unidade}. Depois deste lançamento ficará com ${qtd(saldoMarca - quantidade)}. Confirma mesmo assim?`,
      };
    }
  }

  const { error } =
    tipo === "TRANSFERENCIA"
      ? await supabase.rpc("transferir_entre_marcas", {
          produto: produtoId,
          marca_origem: marcaId,
          marca_destino: destinoId,
          quantidade,
          motivo,
        })
      : await supabase.rpc("lancar_movimentos", {
          itens: [{ produto_id: produtoId, marca_id: marcaId, quantidade }],
          tipo,
          motivo: motivo || undefined,
          documento: documento || undefined,
        });
  if (error) return { erro: mensagemBanco(error.message) };

  revalidatePath("/estoque");
  revalidatePath("/");
  redirect(`/estoque/${encodeURIComponent(codigo)}?ok=${encodeURIComponent(`${ROTULO[tipo]} de ${qtd(quantidade)} ${p.unidade} lançada.`)}`);
}

export interface ProdutoBusca {
  id: string;
  codigo: string;
  descricao: string;
  unidade: string;
  saldo: number;
  porMarca: Record<string, number>;
}

/** Busca rápida para os seletores de produto (lote, inventário, lançar). */
export async function buscarProdutos(termo: string): Promise<ProdutoBusca[]> {
  await exigirSessaoAtiva();
  if (termo.trim().length < 2) return [];
  const supabase = await clienteServidor();
  const { data } = await supabase.rpc("buscar_estoque", { termo }).range(0, 14);
  return (data ?? []).map((p) => ({
    id: p.id!,
    codigo: p.codigo!,
    descricao: p.descricao!,
    unidade: p.unidade!,
    saldo: Number(p.saldo ?? 0),
    porMarca: (p.por_marca ?? {}) as Record<string, number>,
  }));
}

export interface ItemLote {
  produtoId: string;
  marcaId: number;
  quantidade: number;
}

export interface EstadoLote {
  erro?: string;
  ok?: string;
}

/** Lote: tudo ou nada (se um item falhar, nada é gravado). */
export async function lancarLote(dados: {
  tipo: "ENTRADA" | "SAIDA";
  itens: ItemLote[];
  motivo: string;
  documento: string;
}): Promise<EstadoLote> {
  const s = await exigirSessaoAtiva();
  if (!lancaEstoque(s.papel)) return { erro: "Seu papel não permite lançar estoque." };
  if (dados.tipo !== "ENTRADA" && dados.tipo !== "SAIDA") return { erro: "Tipo inválido." };
  if (!dados.itens.length) return { erro: "Adicione pelo menos um item." };
  if (dados.itens.some((i) => !(i.quantidade > 0))) return { erro: "Todas as quantidades precisam ser maiores que zero." };
  if (!dados.documento.trim()) return { erro: "Informe a nota fiscal ou o documento do lote." };

  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("lancar_movimentos", {
    itens: dados.itens.map((i) => ({ produto_id: i.produtoId, marca_id: i.marcaId, quantidade: i.quantidade })),
    tipo: dados.tipo,
    motivo: dados.motivo.trim() || undefined,
    documento: dados.documento.trim(),
  });
  if (error) return { erro: mensagemBanco(error.message) };
  revalidatePath("/estoque");
  revalidatePath("/");
  return { ok: `${dados.itens.length} ${dados.itens.length === 1 ? "item lançado" : "itens lançados"} (${dados.documento.trim()}).` };
}
