import type { Database } from "./supabase/tipos-banco";

export type Etapa = Database["public"]["Enums"]["etapa_pedido"];
export type SituacaoItem = Database["public"]["Enums"]["situacao_item_pedido"];

/** Esteira do pedido por setor (Victor, 14/12/2026): Vendido (Vendas define os itens) → Separação (Estoque) →
 * Fabricação (Fábrica, só se tem item FABRICAR) → Paletização (Estoque) → Enviado (sai do estoque) → Entregue.
 * O Financeiro não trava: só marca "conferido". CONFIRMADO/PAGO são de pedidos antigos (contam como depois da separação). */
export const ETAPAS: Etapa[] = ["VENDIDO", "CONFERENCIA", "FABRICACAO", "PALETIZADO", "ENVIADO", "ENTREGUE"];

/** Etapas que este pedido percorre (sem Fabricação quando não tem item para fabricar). */
export function etapasDoPedido(temFabricar: boolean): Etapa[] {
  return temFabricar ? ETAPAS : ETAPAS.filter((e) => e !== "FABRICACAO");
}

export const NOME_ETAPA: Record<Etapa, string> = {
  VENDIDO: "Vendido",
  CONFERENCIA: "Separação",
  FABRICACAO: "Fabricação",
  PALETIZADO: "Paletização",
  CONFIRMADO: "Confirmado",
  PAGO: "Pago",
  ENVIADO: "Enviado",
  ENTREGUE: "Entregue",
  CANCELADO: "Cancelado",
};

export const COR_ETAPA: Record<Etapa, string> = {
  VENDIDO: "bg-superficie-2 text-marca",
  CONFERENCIA: "bg-alerta-fundo text-alerta",
  FABRICACAO: "bg-alerta-fundo text-alerta",
  PALETIZADO: "bg-superficie-2 text-marca",
  CONFIRMADO: "bg-superficie-2 text-marca",
  PAGO: "bg-ok-fundo text-ok",
  ENVIADO: "bg-superficie-2 text-marca",
  ENTREGUE: "bg-ok-fundo text-ok",
  CANCELADO: "bg-neutro-fundo text-neutro",
};

/** Quem está com o pedido em cada etapa e o que fazer (texto de ajuda na tela). */
export const AJUDA_PROXIMA: Partial<Record<Etapa, string>> = {
  VENDIDO: "Vendas: diga de onde sai cada item (estoque, encomendar ou fabricar) e mande para a separação.",
  CONFERENCIA: "Estoque: separe os itens. Ao terminar, avance (vai para a Fábrica se tiver item a fabricar).",
  FABRICACAO: "Fábrica: ao terminar os itens, avance para a paletização.",
  PALETIZADO: "Estoque: arrume em palete e marque como enviado (os itens reservados saem do estoque).",
  CONFIRMADO: "Ao marcar como enviado, os itens reservados saem do estoque.",
  PAGO: "Ao marcar como enviado, os itens reservados saem do estoque.",
  ENVIADO: "Quando o cliente receber, marque como entregue.",
};

/** Texto do botão de avançar. */
export const BOTAO_PROXIMA: Partial<Record<Etapa, string>> = {
  CONFERENCIA: "Mandar para a separação",
  FABRICACAO: "Separação feita: mandar para a fábrica",
  PALETIZADO: "Pronto: mandar para paletização",
  ENVIADO: "Marcar como enviado",
  ENTREGUE: "Marcar como entregue",
};

export const NOME_SITUACAO: Record<SituacaoItem, string> = {
  PENDENTE: "Pendente",
  ESTOQUE: "Do estoque",
  ENCOMENDAR: "Encomendar",
  FABRICAR: "Fabricar",
};

export function proximaEtapa(e: Etapa, temFabricar = false): Etapa | null {
  switch (e) {
    case "VENDIDO":
      return "CONFERENCIA";
    case "CONFERENCIA":
      return temFabricar ? "FABRICACAO" : "PALETIZADO";
    case "FABRICACAO":
      return "PALETIZADO";
    case "PALETIZADO":
    case "CONFIRMADO":
    case "PAGO":
      return "ENVIADO";
    case "ENVIADO":
      return "ENTREGUE";
    default:
      return null;
  }
}

export function etapaAnterior(e: Etapa, temFabricar = false): Etapa | null {
  switch (e) {
    case "CONFERENCIA":
      return "VENDIDO";
    case "FABRICACAO":
    case "CONFIRMADO":
    case "PAGO":
      return "CONFERENCIA";
    case "PALETIZADO":
      return temFabricar ? "FABRICACAO" : "CONFERENCIA";
    default:
      return null;
  }
}

/** Quem conduz pedidos inteiros: volta etapa, cancela, define itens (igual à regra do banco). */
export function conduzPedidos(papel: string | null | undefined): boolean {
  return papel === "admin" || papel === "gerente" || papel === "vendas";
}

/** Cada setor avança a própria etapa (igual a mudar_etapa_pedido no banco). */
export function podeAvancar(papel: string | null | undefined, de: Etapa, para: Etapa): boolean {
  if (conduzPedidos(papel)) return true;
  if (de === "CONFERENCIA" && (para === "FABRICACAO" || para === "PALETIZADO")) return papel === "estoque";
  if (de === "FABRICACAO" && para === "PALETIZADO") return papel === "fabrica" || papel === "estoque";
  if (["PALETIZADO", "CONFIRMADO", "PAGO"].includes(de) && para === "ENVIADO") return papel === "estoque" || papel === "logistica";
  if (de === "ENVIADO" && para === "ENTREGUE") return papel === "estoque" || papel === "logistica";
  return false;
}

/** Quem marca "Financeiro conferiu". */
export function confereFinanceiro(papel: string | null | undefined): boolean {
  return papel === "admin" || papel === "gerente" || papel === "financeiro";
}

export function vePagamentos(papel: string | null | undefined): boolean {
  return ["admin", "gerente", "vendas", "financeiro", "leitura"].includes(papel ?? "");
}
