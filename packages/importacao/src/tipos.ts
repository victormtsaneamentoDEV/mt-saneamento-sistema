/** Linha crua de uma aba: cabeçalho → valor. */
export type Linha = Record<string, unknown>;

/** Abas da planilha "ESTOQUE MODELO APPSHEET" que a importação usa. */
export interface PlanilhaEstoque {
  Produtos: Linha[];
  Estoque_Inicial_Marca: Linha[];
  Movimentacoes: Linha[];
  Marcas: Linha[];
  /** Totais que o painel atual mostra (para comparar). */
  Painel: Linha[];
}

export type Unidade = "UN" | "M" | "MM";
export type TipoMov = "INICIAL" | "ENTRADA" | "SAIDA";

export interface ProdutoImport {
  codigo: string;
  codigoOriginal: string | null;
  categoria: string;
  descricao: string;
  unidade: Unidade;
  tipo: string | null;
  modelo: string | null;
  medida: string | null;
  dn: number | null;
  ativo: boolean;
  emRevisao: boolean;
  obsRevisao: string | null;
  estoqueMinimo: number;
  minimoDefinido: boolean;
  valorUnitario: number | null;
}

export interface MovimentoImport {
  origemId: string;
  codigoProduto: string;
  marca: string;
  tipo: TipoMov;
  quantidade: number;
  /** ISO com fuso de Cuiabá, ex.: 2026-10-20T10:09:34-04:00 (null = data da importação). */
  ocorridoEm: string | null;
  motivo: string | null;
  documento: string | null;
  observacoes: string | null;
  responsavel: string | null;
}

export interface Rejeicao {
  aba: string;
  linha: number;
  id: string;
  motivo: string;
}

export interface Aviso {
  tipo: string;
  detalhe: string;
}

export interface DadosImportacao {
  marcas: string[];
  categorias: string[];
  produtos: ProdutoImport[];
  movimentos: MovimentoImport[];
  rejeicoes: Rejeicao[];
  avisos: Aviso[];
}
