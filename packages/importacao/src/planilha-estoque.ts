/**
 * Planilha do estoque (contagem do Leandro): acha o cabeçalho sozinho e lê código, descrição, marca,
 * quantidade contada, custo, unidade e categoria — com os nomes de coluna mais comuns.
 * Função pura (recebe as linhas da aba); quem casa com os produtos do banco é a tela.
 */

export interface LinhaEstoquePlanilha {
  /** Aba de onde veio a linha (planilha com várias abas). */
  aba?: string;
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
  /** Planilha de controle (ESTOQUE ATUAL + ENTRADA − SAÍDA = TOTAL). */
  entrada?: string;
  saida?: string;
  total?: string;
}

export interface ResultadoPlanilhaEstoque {
  aba?: string;
  colunas: ColunasEncontradas;
  itens: LinhaEstoquePlanilha[];
  rejeitadas: Array<{ linha: number; motivo: string; aba?: string }>;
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
  // "DISCRIÇÃO" (com I) é como está na planilha de controle do estoque.
  descricao: { aceita: [/^D[EI]SCRI(CAO|C)/, /^(PRODUTO|ITEM|MATERIAL|NOME)\b/, /D[EI]SCRI/] },
  marca: { aceita: [/^MARCA\b/, /^(FORNECEDOR|FABRICANTE)\b/] },
  quantidade: {
    aceita: [/CONTAD|CONTAGEM/, /^(QUANTIDADE|QTDE?|QTD\.?)\b/, /^(SALDO|ESTOQUE)\b/, /QUANT|QTD/],
    recusa: /SISTEMA|MINIM|RESERV|DISPON/,
  },
  custo: { aceita: [/^CUSTO\b/, /^(VALOR|PRECO|PRECO) UNIT/, /^(VALOR|PRECO|VLR)\b/], recusa: /TOTAL|VENDA/ },
  unidade: { aceita: [/^(UN|UND|UNID|UNIDADE|UM)\.?$/] },
  categoria: { aceita: [/^(CATEGORIA|GRUPO|FAMILIA|TIPO)\b/] },
  entrada: { aceita: [/^ENTRADAS?$/] },
  saida: { aceita: [/^SAIDAS?$/] },
  total: { aceita: [/^TOTAL$/, /^SALDO FINAL$/] },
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
  for (const campo of ["total", "entrada", "saida", "quantidade", "custo", "marca", "unidade", "categoria", "codigo", "descricao"] as Campo[]) {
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
  const rejeitadas: Array<{ linha: number; motivo: string; aba?: string }> = [];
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
    // Planilha de controle: a contagem é o TOTAL (estoque atual + entrada − saída). Se a linha não tem nada
    // em estoque atual/entrada/saída, não foi contada (o TOTAL "0" vem só da fórmula).
    const controle = cols.total !== undefined && (cols.entrada !== undefined || cols.saida !== undefined);
    let quantidade: number | null;
    if (controle) {
      const partes = [cols.quantidade, cols.entrada, cols.saida].map((c) => (c === undefined ? null : lerNumero(l[c])));
      if (partes.some((p) => p !== null && Number.isNaN(p))) quantidade = Number.NaN;
      else if (partes.every((p) => p === null)) quantidade = null;
      else {
        const t = lerNumero(l[cols.total!]);
        quantidade = t !== null && !Number.isNaN(t) ? t : (partes[0] ?? 0) + (partes[1] ?? 0) - (partes[2] ?? 0);
      }
    } else quantidade = cols.quantidade === undefined ? null : lerNumero(l[cols.quantidade]);
    const custo = cols.custo === undefined ? null : lerNumero(l[cols.custo]);
    if (quantidade !== null && Number.isNaN(quantidade)) {
      rejeitadas.push({ linha: n, aba, motivo: `Quantidade "${String(l[cols.quantidade ?? cols.total!])}" não é um número.` });
      continue;
    }
    if (quantidade !== null && quantidade < 0) {
      rejeitadas.push({ linha: n, aba, motivo: "Quantidade negativa: a contagem não pode ser menor que zero." });
      continue;
    }
    if (custo !== null && (Number.isNaN(custo) || custo < 0)) {
      rejeitadas.push({ linha: n, aba, motivo: `Custo "${String(l[cols.custo!])}" não é um valor válido.` });
      continue;
    }
    if (quantidade === null && custo === null) continue; // não contou nem tem custo: nada a fazer
    itens.push({
      aba,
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

/**
 * Lê TODAS as abas que têm cabeçalho reconhecido (planilha de controle do estoque tem uma aba por categoria)
 * e junta os itens; cada item guarda a aba de onde veio. Abas sem cabeçalho (capa, resumo) são puladas.
 */
export function lerPlanilhaEstoqueAbas(abas: Array<{ nome: string; linhas: unknown[][] }>): ResultadoPlanilhaEstoque {
  let erro: Error | null = null;
  const lidas: ResultadoPlanilhaEstoque[] = [];
  for (const a of abas) {
    try {
      lidas.push(lerPlanilhaEstoque(a.linhas, a.nome.trim()));
    } catch (e) {
      erro ??= e as Error;
    }
  }
  if (!lidas.length) throw erro ?? new Error("Planilha vazia.");
  return {
    aba: lidas.length === 1 ? lidas[0]!.aba : `${lidas.length} abas`,
    colunas: lidas[0]!.colunas,
    itens: lidas.flatMap((r) => r.itens),
    rejeitadas: lidas.flatMap((r) => r.rejeitadas),
  };
}
