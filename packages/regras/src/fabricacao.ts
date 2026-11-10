/**
 * Fabricação de tubos sob encomenda: ao fabricar, o sistema dá baixa no estoque
 * do TUBO BASE (em mm) e dos FLANGES usados (decisão de 10/11/2026).
 */
export interface OrdemFabricacao {
  /** Comprimento de cada tubo fabricado, em mm. */
  comprimentoMm: number;
  /** Quantidade de tubos fabricados nesta ordem. */
  quantidade: number;
  /** Flanges por tubo (TFL = 2, TFP = 1, TFLAV = 3 …). */
  flangesPorTubo: number;
}

export interface ConsumoFabricacao {
  /** Total a baixar do tubo base, em mm. */
  tuboBaseMm: number;
  /** Total de flanges a baixar, em UN. */
  flanges: number;
}

export function consumoFabricacao(o: OrdemFabricacao): ConsumoFabricacao {
  if (!(o.comprimentoMm > 0)) throw new Error("Comprimento precisa ser maior que zero (em mm).");
  if (!Number.isInteger(o.quantidade) || o.quantidade <= 0) throw new Error("Quantidade de tubos precisa ser inteira e maior que zero.");
  if (!Number.isInteger(o.flangesPorTubo) || o.flangesPorTubo < 0) throw new Error("Flanges por tubo inválido.");
  return {
    tuboBaseMm: Math.round(o.comprimentoMm) * o.quantidade,
    flanges: o.flangesPorTubo * o.quantidade,
  };
}
