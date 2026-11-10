import { validarQuantidade, type Unidade } from "@mt-saneamento/regras";

/** Lê quantidade digitada no padrão brasileiro: "10", "1,5", "1.250,5". */
export function lerQuantidade(texto: string): number | null {
  const t = texto.trim().replace(/\s/g, "");
  if (!t) return null;
  if (!/^\d{1,3}(\.\d{3})*(,\d+)?$|^\d+(,\d+)?$|^\d+(\.\d+)?$/.test(t)) return null;
  // "1.250,5" → 1250.5 · "1,5" → 1.5 · "1.5" (ponto decimal) → 1.5
  const n = t.includes(",") ? Number(t.replace(/\./g, "").replace(",", ".")) : /^\d{1,3}(\.\d{3})+$/.test(t) ? Number(t.replace(/\./g, "")) : Number(t);
  return Number.isFinite(n) ? n : null;
}

/** Mensagem de erro (ou null) para a quantidade de um produto. */
export function erroQuantidade(texto: string, unidade: string): string | null {
  const q = lerQuantidade(texto);
  if (q === null) return "Digite a quantidade (ex.: 10 ou 2,5).";
  if (unidade !== "UN" && unidade !== "M" && unidade !== "MM") return "Unidade do produto inválida.";
  return validarQuantidade(q, unidade as Unidade);
}

export type TipoLancamento = "ENTRADA" | "SAIDA" | "AJUSTE_ENTRADA" | "AJUSTE_SAIDA" | "TRANSFERENCIA";

export const TIPOS_LANCAMENTO: Array<{ valor: TipoLancamento; rotulo: string }> = [
  { valor: "ENTRADA", rotulo: "Entrada" },
  { valor: "SAIDA", rotulo: "Saída" },
  { valor: "AJUSTE_ENTRADA", rotulo: "Ajuste +" },
  { valor: "AJUSTE_SAIDA", rotulo: "Ajuste −" },
  { valor: "TRANSFERENCIA", rotulo: "Transferir marca" },
];

export function ehTipoLancamento(v: unknown): v is TipoLancamento {
  return TIPOS_LANCAMENTO.some((t) => t.valor === v);
}

export const MOTIVOS_RAPIDOS: Record<TipoLancamento, string[]> = {
  ENTRADA: ["Compra", "Devolução de cliente", "Fabricação"],
  SAIDA: ["Venda", "Consumo na fabricação", "Devolução ao fornecedor"],
  AJUSTE_ENTRADA: ["Contagem física", "Erro de lançamento"],
  AJUSTE_SAIDA: ["Contagem física", "Avaria/perda", "Erro de lançamento"],
  TRANSFERENCIA: ["Etiqueta/marca conferida", "Erro de marca no lançamento"],
};

/** Tipos que exigem motivo (o banco também exige). */
export function exigeMotivo(t: TipoLancamento): boolean {
  return t === "AJUSTE_ENTRADA" || t === "AJUSTE_SAIDA" || t === "TRANSFERENCIA";
}

/** Tira da marca: saídas e ajustes −, e a origem da transferência. */
export function tiraDaMarca(t: TipoLancamento): boolean {
  return t === "SAIDA" || t === "AJUSTE_SAIDA" || t === "TRANSFERENCIA";
}

/**
 * Marca sugerida: entrada → a preferida (PAM); saída → a que tem mais saldo (senão a preferida).
 * `marcas` vem em ordem de prioridade.
 */
export function marcaSugerida(
  tipo: TipoLancamento,
  marcas: Array<{ id: number; nome: string }>,
  saldoPorMarca: Record<string, number>,
): number | null {
  if (!marcas.length) return null;
  if (tiraDaMarca(tipo)) {
    const comSaldo = marcas.filter((m) => (saldoPorMarca[m.nome] ?? 0) > 0).sort((a, b) => (saldoPorMarca[b.nome] ?? 0) - (saldoPorMarca[a.nome] ?? 0));
    if (comSaldo.length) return comSaldo[0]!.id;
  }
  return marcas[0]!.id;
}
