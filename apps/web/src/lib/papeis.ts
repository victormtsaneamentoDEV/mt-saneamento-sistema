import type { Database } from "./supabase/tipos-banco";

export type Papel = Database["public"]["Enums"]["papel"];

export const PAPEIS: Papel[] = ["admin", "gerente", "vendas", "estoque", "fabrica", "financeiro", "logistica", "leitura"];

export const NOME_PAPEL: Record<Papel, string> = {
  admin: "Admin",
  gerente: "Gerente (chefe)",
  vendas: "Vendas",
  estoque: "Estoque",
  fabrica: "Fábrica",
  financeiro: "Financeiro",
  logistica: "Logística",
  leitura: "Só leitura",
};

export const DESCRICAO_PAPEL: Record<Papel, string> = {
  admin: "Pode tudo, inclusive liberar usuários.",
  gerente: "Tudo de Vendas, mais custo, margem e visão gerencial.",
  vendas: "Orça, aprova, vê custo e margem.",
  estoque: "Lança entradas e saídas. Não vê custo.",
  fabrica: "Recebe os pedidos com itens a fabricar e marca quando termina. Não vê custo.",
  financeiro: "Confere os pedidos novos e cuida dos pagamentos.",
  logistica: "Envia os pedidos paletizados e marca a entrega. Não vê custo.",
  leitura: "Só consulta.",
};

/** Quem enxerga custo, valor de estoque e margem (igual à regra do banco). */
export function veCusto(papel: Papel | null | undefined): boolean {
  return papel === "admin" || papel === "gerente" || papel === "vendas" || papel === "leitura";
}

/** Quem lança movimento de estoque (igual à regra do banco). */
export function lancaEstoque(papel: Papel | null | undefined): boolean {
  return papel === "admin" || papel === "gerente" || papel === "estoque";
}

export function ehAdmin(papel: Papel | null | undefined): boolean {
  return papel === "admin";
}

export function ehPapel(v: unknown): v is Papel {
  return typeof v === "string" && (PAPEIS as string[]).includes(v);
}

/**
 * Quem faz o pedido de compra PAM (tem preço de tabela): Admin e Gerente.
 * Permissões por setor (30/11/2026): no banco só Admin, Gerente e Estoque criam compras; Estoque não vê preço.
 */
export function fazPedidoPam(papel: Papel | null | undefined): boolean {
  return papel === "admin" || papel === "gerente";
}

/** Quem registra compras (pedido de reposição ao fornecedor): Admin, Gerente e Estoque (igual ao banco). */
export function registraCompra(papel: Papel | null | undefined): boolean {
  return papel === "admin" || papel === "gerente" || papel === "estoque";
}

/** Quem lança e baixa pagamentos dos pedidos: Admin, Gerente e Financeiro (igual ao banco). */
export function lancaPagamento(papel: Papel | null | undefined): boolean {
  return papel === "admin" || papel === "gerente" || papel === "financeiro";
}
