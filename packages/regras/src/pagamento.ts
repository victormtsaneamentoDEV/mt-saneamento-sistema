import { paraCentavos, paraReais } from "./dinheiro";

/**
 * Condição de pagamento (decisão de 10/11/2026): à vista, ou ENTRADA + 3 a 12 parcelas.
 * A etapa "Pago" do pedido é cumprida quando a ENTRADA (ou o à vista) é recebida;
 * as parcelas ficam anotadas no pedido (sem integração bancária).
 * O texto que aparece no rodapé do PDF continua livre e editável.
 */
export type CondicaoPagamento =
  | { tipo: "A_VISTA" }
  | { tipo: "ENTRADA_PARCELAS"; entrada: number; parcelas: number };

export const PARCELAS_MIN = 3;
export const PARCELAS_MAX = 12;

/** Devolve a mensagem de erro, ou null se estiver tudo certo. */
export function validarCondicaoPagamento(total: number, c: CondicaoPagamento): string | null {
  if (!(total > 0)) return "Total do pedido precisa ser maior que zero.";
  if (c.tipo === "A_VISTA") return null;
  if (!(c.entrada > 0)) return "Informe o valor da entrada.";
  if (c.entrada >= total) return "A entrada precisa ser menor que o total (senão é à vista).";
  if (!Number.isInteger(c.parcelas) || c.parcelas < PARCELAS_MIN || c.parcelas > PARCELAS_MAX) {
    return `O número de parcelas precisa ser de ${PARCELAS_MIN} a ${PARCELAS_MAX}.`;
  }
  return null;
}

/**
 * Divide o saldo (total − entrada) em parcelas iguais; os centavos que sobram
 * vão para a última, para a soma fechar exatamente.
 */
export function dividirParcelas(total: number, entrada: number, parcelas: number): number[] {
  const erro = validarCondicaoPagamento(total, { tipo: "ENTRADA_PARCELAS", entrada, parcelas });
  if (erro) throw new Error(erro);
  const restante = paraCentavos(total) - paraCentavos(entrada);
  const base = Math.floor(restante / parcelas);
  const valores = Array.from({ length: parcelas }, () => base);
  valores[parcelas - 1] = base + (restante - base * parcelas);
  return valores.map(paraReais);
}

export interface RegistroRecebimento {
  tipo: "A_VISTA" | "ENTRADA" | "PARCELA";
  recebidoEm: Date | null;
}

/** "Pago" está cumprido quando a entrada (ou o à vista) já foi recebida. */
export function etapaPagoCumprida(registros: Iterable<RegistroRecebimento>): boolean {
  for (const r of registros) if ((r.tipo === "ENTRADA" || r.tipo === "A_VISTA") && r.recebidoEm) return true;
  return false;
}
