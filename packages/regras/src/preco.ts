import {
  arredondar2,
  arredondarParaCimaReais,
  paraCentavos,
  paraReais,
} from "./dinheiro";

/**
 * Multiplicador padrão (configurável em Configurações): custo × 1,5.
 * Definido pelo Victor em 11/11/2026 conferindo a proposta URBAN item a item.
 */
export const MULTIPLICADOR_PADRAO = 1.5;

/** Multiplicador do tubo fabricado (configuração `multiplicador_fabricado`): custo × 1,4. */
export const MULTIPLICADOR_FABRICADO = 1.4;

/**
 * Multiplicador digitado com até 4 casas que equivale a "custo ÷ 0,xx" (ex.: 1,6667 = ÷ 0,60) vira o valor
 * exato com 8 casas — senão 432 × 1,6667 = 720,01 → R$ 721, quando ÷ 0,60 dá R$ 720.
 */
export function normalizarMultiplicador(m: number): number {
  for (let divisor = 50; divisor <= 99; divisor++) {
    const exato = Math.round((100 / divisor) * 1e8) / 1e8;
    if (Math.abs(m - exato) < 0.00005) return exato;
  }
  return m;
}

/** Mostra o multiplicador com até 4 casas, vírgula decimal (1,66666667 → "1,6667"). */
export function formatarMultiplicador(m: number): string {
  return String(Math.round(m * 1e4) / 1e4).replace(".", ",");
}

/** IPI padrão de tubos e conexões quando o item não traz alíquota própria. */
export const IPI_PADRAO = 0.0325;

export interface FontesMultiplicador {
  /** Multiplicador global (Configurações). */
  global: number;
  /** Exceção por marca, se houver. */
  porMarca?: number | null;
  /** Exceção por produto, se houver. */
  porProduto?: number | null;
  /** Valor digitado pelo vendedor no item (ex.: desconto para fechar negócio). */
  manual?: number | null;
}

/**
 * Escolhe o multiplicador do item.
 * Prioridade: manual (item) > produto > marca > global.
 */
export function resolverMultiplicador(f: FontesMultiplicador): number {
  const escolhido = [f.manual, f.porProduto, f.porMarca, f.global].find(
    (m): m is number => typeof m === "number" && Number.isFinite(m),
  );
  if (escolhido === undefined || escolhido <= 0) {
    throw new Error(
      "Multiplicador inválido: precisa ser um número maior que zero.",
    );
  }
  return escolhido;
}

export interface EntradaPreco {
  /** Custo unitário de compra COM IPI (valor de estoque). */
  custoComIpi: number;
  multiplicador: number;
  /** Alíquota de IPI em fração (0,0325 = 3,25%). */
  aliquotaIpi: number;
  /** Desconto do item em fração (0 a 0,05 = no máximo 5%). */
  desconto?: number;
  /**
   * Encargos somados "por dentro" (fração): PIS, COFINS, ICMS efetivo, IPI do item, despesas, frete (CIF) e DIFAL,
   * quando o orçamento soma os encargos no preço; senão, só o DIFAL. Igual à coluna `encargos` do banco.
   */
  encargos?: number;
}

/** Desconto máximo por item (Victor, 11/11/2026): 5%. */
export const DESCONTO_MAXIMO = 0.05;
/** Opções da lista de desconto: 0%, 1%, … 5%. */
export const OPCOES_DESCONTO = [0, 0.01, 0.02, 0.03, 0.04, 0.05] as const;

export interface PrecoItem {
  /** Preço unitário de venda COM IPI — sempre reais inteiros. */
  precoComIpi: number;
  /** Preço unitário SEM IPI (coluna "VALOR UNIT. SEM IPI" da proposta). */
  precoSemIpi: number;
  /** IPI unitário em R$ (coluna "IPI UNIT."). */
  ipiUnitario: number;
  /** Margem bruta unitária em R$ (preço com IPI − custo com IPI). Uso interno. */
  margemUnitaria: number;
  /** Margem sobre o custo em fração (0,6 = 60%). Uso interno. */
  margemPercentual: number;
  /** true se o multiplicador deixou o preço abaixo do custo. */
  abaixoDoCusto: boolean;
}

/**
 * Separa o IPI de um preço que já o inclui, como na proposta:
 * sem IPI = preço ÷ (1 + alíquota), arredondado em centavos; IPI = diferença.
 * Assim "sem IPI + IPI" sempre fecha exatamente no preço com IPI.
 */
export function desmembrarIpi(precoComIpi: number, aliquotaIpi: number) {
  if (aliquotaIpi < 0)
    throw new Error("Alíquota de IPI não pode ser negativa.");
  const comCent = paraCentavos(precoComIpi);
  const semCent = paraCentavos(arredondar2(precoComIpi / (1 + aliquotaIpi)));
  return {
    precoSemIpi: paraReais(semCent),
    ipiUnitario: paraReais(comCent - semCent),
  };
}

/**
 * Regra de preço da MT Saneamento (confirmada pelo Victor em 10/11/2026; desconto em 11/11/2026):
 *   preço com IPI = ARRED.PARA.CIMA(custo com IPI × multiplicador × (1 − desconto)) em reais inteiros
 *   preço sem IPI = preço com IPI ÷ (1 + alíquota de IPI)
 */
export function calcularPrecoItem({
  custoComIpi,
  multiplicador,
  aliquotaIpi,
  desconto = 0,
  encargos = 0,
}: EntradaPreco): PrecoItem {
  if (!(custoComIpi >= 0)) throw new Error("Custo inválido.");
  if (!(multiplicador > 0))
    throw new Error("Multiplicador inválido: precisa ser maior que zero.");
  if (!(desconto >= 0 && desconto <= DESCONTO_MAXIMO + 1e-9))
    throw new Error("Desconto máximo por item é 5%.");
  if (!(encargos >= 0 && encargos < 0.8)) throw new Error("Encargos inválidos.");
  // Igual ao banco: ceil(round(custo × multiplicador × (1 − desconto) ÷ (1 − encargos), 4)).
  const precoComIpi = arredondarParaCimaReais(
    (custoComIpi * multiplicador * (1 - desconto)) / (1 - encargos),
  );
  const { precoSemIpi, ipiUnitario } = desmembrarIpi(precoComIpi, aliquotaIpi);
  const margemUnitaria = arredondar2(precoComIpi - custoComIpi);
  return {
    precoComIpi,
    precoSemIpi,
    ipiUnitario,
    margemUnitaria,
    margemPercentual: custoComIpi > 0 ? margemUnitaria / custoComIpi : 0,
    abaixoDoCusto: precoComIpi < custoComIpi,
  };
}

/** Total do item = preço unitário com IPI × quantidade (arredondado em centavos). */
export function totalItem(precoComIpi: number, quantidade: number): number {
  return arredondar2(precoComIpi * quantidade);
}

/** Soma totais em centavos para não acumular erro. */
export function somarTotais(totais: number[]): number {
  return paraReais(totais.reduce((s, t) => s + paraCentavos(t), 0));
}

/** Custo sem IPI → custo com IPI (quando a tabela do fornecedor só traz o "sem IPI"). */
export function custoComIpi(custoSemIpi: number, aliquotaIpi: number): number {
  return Math.round(custoSemIpi * (1 + aliquotaIpi) * 1e4) / 1e4;
}
