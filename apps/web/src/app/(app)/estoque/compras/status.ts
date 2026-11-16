export const NOME_STATUS = { PEDIDO: "A caminho", PARCIAL: "Chegou parte", RECEBIDA: "Recebida", CANCELADA: "Cancelada" } as const;
export const COR_STATUS = {
  PEDIDO: "bg-alerta-fundo text-alerta",
  PARCIAL: "bg-alerta-fundo text-alerta",
  RECEBIDA: "bg-ok-fundo text-ok",
  CANCELADA: "bg-superficie-2 text-texto-suave",
} as const;
/** "2026-11-30" → "30/11/2026". */
export const dataBr = (iso: string | null | undefined) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : null);
