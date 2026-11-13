/**
 * Planilha do estoque (contagem do Leandro): acha o cabeçalho sozinho e lê código, descrição, marca,
 * quantidade contada, custo, unidade e categoria — com os nomes de coluna mais comuns.
 * Função pura (recebe as linhas da aba); quem casa com os produtos do banco é a tela.
 */

export interface LinhaEstoquePlanilha {
  /** Número da linha no Excel (1 = primeira linha). */
  linha: number;
  codigo: string | null;
  descricao: string | null;
  marca: string | null;
  /** Quantidade contada (vazio = não contou este item). */
  quantidade: number | null;
  /** Custo com IPI por unidade. */
  custo: number | null;
  unidade: string | null;
  categoria: string | null;
}

export interface ColunasEncontradas {
  codigo?: string;
  descricao?: string;
  marca?: string;
  quantidade?: string;
  custo?: string;
  unidade?: string;
  categoria?: string;
}

export interface ResultadoPlanilhaEstoque {
  aba?: string;
  colunas: ColunasEncontradas;
  itens: LinhaEstoquePlanilha[];
  rejeitadas: Array<{ linha: number; motivo: string }>;
}

type Campo = keyof ColunasEncontradas;

/** Sem acento, maiúsculo, espaços simples. */
export function normalizarTexto(v: unknown): string {
  return String(v ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Padrões de cabeçalho por campo, do mais forte para o mais fraco.
 * "SALDO NO SISTEMA" (coluna do modelo) nunca é lida como quantidade; "VALOR TOTAL" nunca é custo.
 */
const PADROES: Record<Campo, { aceita: RegExp[]; recusa?: RegExp }> = {
  codigo: { aceita: [/^COD(IGO)?\.?$/, /^COD(IGO)?\b/, /\bSKU\b|\bREF(ERENCIA)?\b/] },
  descricao: { aceita: [/^DESCRI(CAO|C)/, /^(PRODUTO|ITEM|MATERIAL|NOME)\b/, /DESCRI/] },
  marca: { aceita: [/^MARCA\b/, /^(FORNECEDOR|FABRICANTE)\b/] },
  quantidade: {
    aceita: [/CONTAD|CONTAGEM/, /^(QUANTIDADE|QTDE?|QTD\.?)\b/, /^(SALDO|ESTOQUE)\b/, /QUANT|QTD/],
    recusa: /SISTEMA|MINIM|RESERV|DISPON/,
  },
  custo: { aceita: [/^CUSTO\b/, /^(VALOR|PRECO|PRECO) UNIT/, /^(VALOR|PRECO|VLR)\b/], recusa: /TOTAL|VENDA/ },
  unidade: { aceita: [/^(UN|UND|UNID|UNIDADE|UM)\.?$/] },
  categoria: { aceita: [/^(CATEGORIA|GRUPO|FAMILIA|TIPO)\b/] },
};

/** Lê número de célula: 12 · "12" · "1.250,5" · "R$ 1.250,50" · "12,5 un". Vazio → null; inválido → NaN. */
export function lerNumero(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : Number.NaN;
  const t = String(v).replace(/R\$|\s|UN\b|UND\b|PC\b|PÇ\b|PCS\b|M\b/gi, "").trim();
  if (!t || t === "-") return null;
  if (/^-?\d{1,3}(\.\d{3})*(,\d+)?$/.test(t) || /^-?\d+(,\d+)?$/.test(t)) return Number(t.replace(/\./g, "").replace(",", "."));
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) return Number(t.replace(/,/g, ""));
  return Number.NaN;
}

function acharColunas(cab: unknown[]): Partial<Record<Campo, number>> {
  const nomes = cab.map(normalizarTexto);
  const achou: Partial<Record<Campo, number>> = {};
  const usadas = new Set<number>();
  // Campos mais específicos primeiro, para "VALOR UNIT" não virar descrição etc.
  for (const campo of ["quantidade", "custo", "marca", "unidade", "categoria", "codigo", "descricao"] as Campo[]) {
    const { aceita, recusa } = PADROES[campo];
    for (const p of aceita) {
      const i = nomes.findIndex((n, idx) => n && !usadas.has(idx) && p.test(n) && !(recusa && recusa.test(n)));
      if (i >= 0) {
        achou[campo] = i;
        usadas.add(i);
        break;
      }
    }
  }
  return achou;
}

const valida = (c: Partial<Record<Campo, number>>) =>
  (c.codigo !== undefined || c.descricao !== undefined) && (c.quantidade !== undefined || c.custo !== undefined);

/** Lê uma aba: procura o cabeçalho nas 15 primeiras linhas. */
export function lerPlanilhaEstoque(linhas: unknown[][], aba?: string): ResultadoPlanilhaEstoque {
  let iCab = -1;
  let cols: Partial<Record<Campo, number>> = {};
  for (let i = 0; i < Math.min(15, linhas.length); i++) {
    const c = acharColunas(linhas[i] ?? []);
    if (valida(c) && Object.keys(c).length > Object.keys(cols).length) {
      iCab = i;
      cols = c;
    }
  }
  if (iCab < 0) {
    throw new Error(
      'Não achei o cabeçalho da planilha. Ela precisa ter uma coluna "CÓDIGO" ou "DESCRIÇÃO" e uma coluna "QUANTIDADE" (ou "CUSTO").',
    );
  }
  const cab = linhas[iCab] ?? [];
  const colunas: ColunasEncontradas = {};
  for (const [k, i] of Object.entries(cols)) colunas[k as Campo] = String(cab[i!] ?? "").trim();

  const itens: LinhaEstoquePlanilha[] = [];
  const rejeitadas: Array<{ linha: number; motivo: string }> = [];
  const texto = (l: unknown[], c?: number) => {
    if (c === undefined) return null;
    const v = l[c];
    const t = v === null || v === undefined ? "" : String(v).replace(/\s+/g, " ").trim();
    return t || null;
  };
  for (let i = iCab + 1; i < linhas.length; i++) {
    const l = linhas[i] ?? [];
    if (!l.some((v) => v !== null && v !== undefined && String(v).trim() !== "")) continue;
    const n = i + 1;
    const codigo = texto(l, cols.codigo);
    const descricao = texto(l, cols.descricao);
    if (!codigo && !descricao) continue; // linha de total, título etc.
    const quantidade = cols.quantidade === undefined ? null : lerNumero(l[cols.quantidade]);
    const custo = cols.custo === undefined ? null : lerNumero(l[cols.custo]);
    if (quantidade !== null && Number.isNaN(quantidade)) {
      rejeitadas.push({ linha: n, motivo: `Quantidade "${String(l[cols.quantidade!])}" não é um número.` });
      continue;
    }
    if (quantidade !== null && quantidade < 0) {
      rejeitadas.push({ linha: n, motivo: "Quantidade negativa: a contagem não pode ser menor que zero." });
      continue;
    }
    if (custo !== null && (Number.isNaN(custo) || custo < 0)) {
      rejeitadas.push({ linha: n, motivo: `Custo "${String(l[cols.custo!])}" não é um valor válido.` });
      continue;
    }
    if (quantidade === null && custo === null) continue; // não contou nem tem custo: nada a fazer
    itens.push({
      linha: n,
      codigo,
      descricao,
      marca: texto(l, cols.marca),
      quantidade,
      custo,
      unidade: texto(l, cols.unidade)?.toUpperCase() ?? null,
      categoria: texto(l, cols.categoria),
    });
  }
  return { aba, colunas, itens, rejeitadas };
}

/** Escolhe a aba certa de um arquivo com várias: a primeira que tem cabeçalho reconhecido. */
export function lerPlanilhaEstoqueAbas(abas: Array<{ nome: string; linhas: unknown[][] }>): ResultadoPlanilhaEstoque {
  let erro: Error | null = null;
  for (const a of abas) {
    try {
      return lerPlanilhaEstoque(a.linhas, a.nome);
    } catch (e) {
      erro ??= e as Error;
    }
  }
  throw erro ?? new Error("Planilha vazia.");
}
