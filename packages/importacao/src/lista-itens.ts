/**
 * Lista de itens enviada pelo cliente / montada pelo vendedor (xlsx ou csv) para virar itens de orçamento.
 * Colunas reconhecidas (qualquer ordem, nomes variados): DESCRIÇÃO/ITEM/PRODUTO, QTD/QTDE/QUANTIDADE, UN/UNIDADE,
 * CUSTO/VALOR/PREÇO (custo com IPI), CÓDIGO/CÓD SAP, IPI (%), APLICAÇÃO.
 */
export interface LinhaLista {
  linha: number;
  descricao: string;
  quantidade: number;
  unidade: "UN" | "M" | "MM";
  custo: number | null;
  codigo: string | null;
  /** fração (0,0325) ou null */
  ipi: number | null;
  aplicacao: "ÁGUA" | "ESGOTO" | null;
}

export interface ResultadoLista {
  itens: LinhaLista[];
  rejeitadas: Array<{ linha: number; motivo: string }>;
}

const norm = (v: unknown) =>
  String(v ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9/%,$ ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const NOMES: Record<keyof Omit<LinhaLista, "linha">, RegExp> = {
  descricao: /^(DESCRICAO|DESCRICAO DO ITEM|ITEM|PRODUTO|MATERIAL DESCRICAO|ESPECIFICACAO)$/,
  quantidade: /^(QTD|QTDE|QUANT|QUANTIDADE)$/,
  unidade: /^(UN|UND|UNID|UNIDADE)$/,
  custo: /^(CUSTO|CUSTO C\/ IPI|CUSTO C\/IPI|CUSTO COM IPI|VALOR|VALOR UNIT|VALOR UNITARIO|PRECO|PRECO UNIT|R\$ UNIT C\/ IPI|CUSTO UNIT)$/,
  codigo: /^(CODIGO|COD|COD SAP|CODIGO SAP)$/,
  ipi: /^(IPI|IPI %|% IPI)$/,
  aplicacao: /^(APLIC|APLICACAO)$/,
};

function numero(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const t = String(v ?? "").trim().replace(/R\$\s*/i, "");
  if (!t) return null;
  const n = Number(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
  return Number.isFinite(n) ? n : null;
}

export function lerListaItens(linhas: unknown[][]): ResultadoLista {
  // Cabeçalho: primeira linha (até a 30ª) que tenha descrição e quantidade.
  let iCab = -1;
  let col: Partial<Record<keyof typeof NOMES, number>> = {};
  for (let i = 0; i < Math.min(linhas.length, 30); i++) {
    const c: typeof col = {};
    (linhas[i] ?? []).forEach((v, j) => {
      const n = norm(v);
      for (const [k, re] of Object.entries(NOMES) as Array<[keyof typeof NOMES, RegExp]>) if (c[k] === undefined && re.test(n)) c[k] = j;
    });
    if (c.descricao !== undefined && c.quantidade !== undefined) {
      iCab = i;
      col = c;
      break;
    }
  }
  if (iCab < 0) throw new Error('Não encontrei as colunas de descrição e quantidade (ex.: "DESCRIÇÃO" e "QTD").');

  const itens: LinhaLista[] = [];
  const rejeitadas: ResultadoLista["rejeitadas"] = [];
  linhas.slice(iCab + 1).forEach((l, k) => {
    const linha = iCab + 2 + k;
    const descricao = String(l[col.descricao!] ?? "").replace(/\s+/g, " ").trim();
    const qtdBruta = l[col.quantidade!];
    if (!descricao && (qtdBruta === null || qtdBruta === undefined || qtdBruta === "")) return; // linha vazia
    const quantidade = numero(qtdBruta);
    if (!descricao) return void rejeitadas.push({ linha, motivo: "sem descrição" });
    if (quantidade === null || quantidade <= 0) return void rejeitadas.push({ linha, motivo: `"${descricao}": quantidade inválida` });
    const un = col.unidade !== undefined ? norm(l[col.unidade]) : "UN";
    const unidade = un === "M" || un === "MT" || un === "METRO" ? "M" : un === "MM" ? "MM" : un === "" || ["UN", "UND", "PC", "PEC", "PECA", "PÇ"].includes(un) ? "UN" : null;
    if (!unidade) return void rejeitadas.push({ linha, motivo: `"${descricao}": unidade "${un}" desconhecida (use UN, M ou MM)` });
    if (unidade === "UN" && !Number.isInteger(quantidade)) return void rejeitadas.push({ linha, motivo: `"${descricao}": UN não aceita fração` });
    const custo = col.custo !== undefined ? numero(l[col.custo]) : null;
    const ipiN = col.ipi !== undefined ? numero(l[col.ipi]) : null;
    const ap = col.aplicacao !== undefined ? norm(l[col.aplicacao]) : "";
    itens.push({
      linha,
      descricao,
      quantidade,
      unidade,
      custo: custo !== null && custo > 0 ? custo : null,
      codigo: col.codigo !== undefined ? String(l[col.codigo] ?? "").trim() || null : null,
      ipi: ipiN === null ? null : ipiN > 1 ? ipiN / 100 : ipiN,
      aplicacao: ap.startsWith("ESG") ? "ESGOTO" : ap.startsWith("AG") ? "ÁGUA" : null,
    });
  });
  return { itens, rejeitadas };
}

/** Lê um CSV simples (separador ";" ou ",", aspas opcionais) em linhas. */
export function lerCsv(texto: string): string[][] {
  const linhas = texto.replace(/^﻿/, "").split(/\r?\n/);
  const sep = (linhas[0]?.split(";").length ?? 0) >= (linhas[0]?.split(",").length ?? 0) ? ";" : ",";
  return linhas.map((l) => {
    const out: string[] = [];
    let atual = "";
    let aspas = false;
    for (let i = 0; i < l.length; i++) {
      const ch = l[i]!;
      if (ch === '"') {
        if (aspas && l[i + 1] === '"') {
          atual += '"';
          i++;
        } else aspas = !aspas;
      } else if (ch === sep && !aspas) {
        out.push(atual);
        atual = "";
      } else atual += ch;
    }
    out.push(atual);
    return out;
  });
}
