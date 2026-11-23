import "server-only";
import { clienteServidor } from "./supabase/servidor";
import type { Database } from "./supabase/tipos-banco";

export type ItemEstoque = Database["public"]["Views"]["estoque_valorizado"]["Row"];

export const FILTROS = ["NEGATIVO", "ZERADO", "REPOR", "OK", "SEM_VALOR", "REVISAO", "SEM_QUANTIDADE"] as const;
export type Filtro = (typeof FILTROS)[number];

export const NOME_FILTRO: Record<Filtro, string> = {
  NEGATIVO: "Negativo",
  ZERADO: "Zerado",
  REPOR: "Repor",
  OK: "OK",
  SEM_VALOR: "Sem valor",
  REVISAO: "Em revisão",
  SEM_QUANTIDADE: "Sem quantidade",
};

export const POR_PAGINA = 30;

export function lerFiltro(v: string | undefined): Filtro | null {
  return (FILTROS as readonly string[]).includes(v ?? "") ? (v as Filtro) : null;
}

export async function buscarEstoque(params: {
  termo?: string;
  filtro?: Filtro | null;
  categoria?: number | null;
  marca?: number | null;
  /** Várias categorias/marcas ao mesmo tempo (caixas de seleção do estoque). */
  categorias?: number[];
  marcas?: number[];
  /** Lista do estoque: esconde quem nunca teve quantidade (Victor, 23/11/2026). */
  ocultarSemQuantidade?: boolean;
  pagina?: number;
}) {
  const supabase = await clienteServidor();
  const pagina = Math.max(1, params.pagina ?? 1);
  const de = (pagina - 1) * POR_PAGINA;
  const { data, count, error } = await supabase
    .rpc(
      "buscar_estoque",
      {
        termo: params.termo || undefined,
        filtro: params.filtro ?? undefined,
        categoria_filtro: params.categoria ?? undefined,
        marca_filtro: params.marca ?? undefined,
        categorias_filtro: params.categorias?.length ? params.categorias : undefined,
        marcas_filtro: params.marcas?.length ? params.marcas : undefined,
        ocultar_sem_quantidade: params.ocultarSemQuantidade || undefined,
      },
      { count: "exact" },
    )
    .range(de, de + POR_PAGINA - 1);
  if (error) throw new Error(`Erro ao buscar estoque: ${error.message}`);
  return { itens: (data ?? []) as ItemEstoque[], total: count ?? 0, pagina, paginas: Math.max(1, Math.ceil((count ?? 0) / POR_PAGINA)) };
}

export interface ResumoEstoque {
  produtos: number;
  com_estoque: number;
  zerados: number;
  repor: number;
  negativos: number;
  em_revisao: number;
  unidades: number;
  ve_custo: boolean;
  sem_valor: number | null;
  valor: number | null;
}

export async function resumoEstoque(): Promise<ResumoEstoque> {
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("resumo_estoque");
  if (error) throw new Error(`Erro ao carregar resumo: ${error.message}`);
  return data as unknown as ResumoEstoque;
}

/** Marcas ativas, na ordem de prioridade (PAM primeiro). */
export async function listarMarcas() {
  const supabase = await clienteServidor();
  const { data } = await supabase.from("marcas").select("id, nome").eq("ativa", true).order("prioridade");
  return data ?? [];
}

export async function listarCategorias() {
  const supabase = await clienteServidor();
  const { data } = await supabase.from("categorias").select("id, nome").order("nome");
  return data ?? [];
}
