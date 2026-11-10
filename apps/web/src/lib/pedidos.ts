import type { Database } from "./supabase/tipos-banco";

export type Etapa = Database["public"]["Enums"]["etapa_pedido"];
export type SituacaoItem = Database["public"]["Enums"]["situacao_item_pedido"];

export const ETAPAS: Etapa[] = ["VENDIDO", "CONFERENCIA", "CONFIRMADO", "PAGO", "ENVIADO", "ENTREGUE"];

export const NOME_ETAPA: Record<Etapa, string> = {
  VENDIDO: "Vendido",
  CONFERENCIA: "Conferência",
  CONFIRMADO: "Confirmado",
  PAGO: "Pago",
  ENVIADO: "Enviado",
  ENTREGUE: "Entregue",
  CANCELADO: "Cancelado",
};

export const COR_ETAPA: Record<Etapa, string> = {
  VENDIDO: "bg-superficie-2 text-marca",
  CONFERENCIA: "bg-alerta-fundo text-alerta",
  CONFIRMADO: "bg-superficie-2 text-marca",
  PAGO: "bg-ok-fundo text-ok",
  ENVIADO: "bg-superficie-2 text-marca",
  ENTREGUE: "bg-ok-fundo text-ok",
  CANCELADO: "bg-neutro-fundo text-neutro",
};

/** O que precisa estar feito para ir para a próxima etapa (texto de ajuda na tela). */
export const AJUDA_PROXIMA: Partial<Record<Etapa, string>> = {
  VENDIDO: "Na conferência, diga de onde sai cada item: estoque (reserva), encomendar ou fabricar.",
  CONFERENCIA: "Todos os itens precisam estar definidos para confirmar.",
  CONFIRMADO: "Registre a entrada (ou o pagamento à vista) como recebida para marcar como pago.",
  PAGO: "Ao marcar como enviado, o estoque reservado é baixado automaticamente (saída com o nº do pedido).",
  ENVIADO: "Quando o cliente receber, marque como entregue.",
};

export const NOME_SITUACAO: Record<SituacaoItem, string> = {
  PENDENTE: "Pendente",
  ESTOQUE: "Do estoque",
  ENCOMENDAR: "Encomendar",
  FABRICAR: "Fabricar",
};

export function proximaEtapa(e: Etapa): Etapa | null {
  const i = ETAPAS.indexOf(e);
  return i >= 0 && i < ETAPAS.length - 1 ? ETAPAS[i + 1]! : null;
}

export function etapaAnterior(e: Etapa): Etapa | null {
  const i = ETAPAS.indexOf(e);
  return i > 0 && e !== "ENVIADO" && e !== "ENTREGUE" ? ETAPAS[i - 1]! : null;
}

/** Quem conduz pedidos (igual à regra do banco). */
export function conduzPedidos(papel: string | null | undefined): boolean {
  return papel === "admin" || papel === "gerente" || papel === "vendas";
}

export function vePagamentos(papel: string | null | undefined): boolean {
  return ["admin", "gerente", "vendas", "financeiro", "leitura"].includes(papel ?? "");
}
