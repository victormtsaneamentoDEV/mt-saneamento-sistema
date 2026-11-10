/**
 * Leitor da tabela de conexões da Angolini (aba "ANGOLINI - 09.2026 - FOB" e versões antigas).
 *
 * A tabela é "resumida": só a primeira linha de cada grupo (código 1.01, 1.02… → grupo 1) traz o nome
 * completo; as seguintes trazem só a variação. Ex.:
 *   1.01  "ADAPTADOR FD PB JGS/PVC DN  50/DE 60"
 *   1.02  " DN  65/DE 75"            → "ADAPTADOR FD PB JGS/PVC DN 65/DE 75"
 * Casos tratados (todos vistos na tabela real):
 *   - continuação começa com "DN"            → nome base (antes do 1º "DN") + continuação
 *   - continuação começa com número ("100 X 80") → nome base até o último "DN" + continuação
 *   - continuação começa com variante "CA20/PVC …" → nome base antes da variante "CA30/PVC" + continuação
 *   - continuação começa com palavra ("CRIVOS DE AÇO…") → é um produto novo; vira a nova linha-base
 * Preços: "UNITÁRIO" (sem IPI), "IPI" (%), "UNITÁRIO C/IPI" de ÁGUA e, quando houver, de ESGOTO.
 */
import { dataIso, percentual, type MetaTabela, type Modalidade } from "./tabela-pam";

export interface ItemAngolini {
  codigo: string;
  item_tabela: null;
  grupo: string;
  figura: null;
  descricao: string;
  usina: null;
  aplicacao: null;
  ncm: null;
  unidade: "UN";
  peso: number | null;
  icms: null;
  ipi: number;
  preco_sem_ipi: number;
  preco_com_ipi: number;
  preco_sem_ipi_esgoto: number | null;
  preco_com_ipi_esgoto: number | null;
}

export interface ResultadoAngolini {
  meta: Omit<MetaTabela, "marca"> & { marca: "ANGOLINI" };
  itens: ItemAngolini[];
  avisos: string[];
  rejeitadas: Array<{ linha: number; motivo: string }>;
}

const espacos = (s: string) => s.replace(/\s+/g, " ").trim();
const norm = (v: unknown) => espacos(String(v ?? "")).toUpperCase();

/** 1.01 → "1.01" · 2.2 → "2.20" · 1.035 → "1.035" · 74.1 → "74.10" */
export function codigoAngolini(v: number): string {
  const s = String(Math.round(v * 1000) / 1000);
  const [int, dec = ""] = s.split(".");
  return `${int}.${dec.padEnd(2, "0")}`;
}

/** Monta o nome completo de uma linha de continuação a partir da linha-base do grupo. */
export function montarDescricao(base: string, continuacao: string): { descricao: string; novaBase: boolean } {
  const b = espacos(base);
  const c = espacos(continuacao);
  if (/^DN\b/i.test(c)) {
    const i = b.search(/\sDN\b/i);
    return { descricao: espacos(`${i >= 0 ? b.slice(0, i) : b} ${c}`), novaBase: false };
  }
  if (/^\d/.test(c)) {
    const m = /^(.*\bDN)\s/i.exec(b);
    return { descricao: espacos(`${m ? m[1] : b} ${c}`), novaBase: false };
  }
  const primeiro = c.split(" ")[0]!;
  if (/^[A-Z]+\d/i.test(primeiro)) {
    // Variante tipo "CA20/PVC": corta a base antes da variante equivalente ("CA30/PVC").
    const i = b.search(/(^|\s)[A-Z]+\d+\//i);
    if (i >= 0) return { descricao: espacos(`${b.slice(0, i)} ${c}`), novaBase: false };
  }
  return { descricao: c, novaBase: true };
}

function numero(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim()) {
    const n = Number(v.trim().replace(/\./g, "").replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

const r4 = (n: number) => Math.round(n * 1e4) / 1e4;

export function lerTabelaAngolini(
  linhas: unknown[][],
  op: { arquivo?: string; emitidaEm?: string; modalidade?: Modalidade; registro?: string } = {},
): ResultadoAngolini {
  const avisos: string[] = [];
  const rejeitadas: ResultadoAngolini["rejeitadas"] = [];

  const iCab = linhas.findIndex((l) => l.some((c) => norm(c) === "CÓDIGO") && l.some((c) => norm(c) === "DESCRIÇÃO"));
  if (iCab < 0) throw new Error('Não encontrei o cabeçalho da tabela Angolini ("CÓDIGO", "DESCRIÇÃO").');
  const cab = linhas[iCab]!.map(norm);
  const acima = (linhas[iCab - 1] ?? []).map(norm);
  const col = {
    codigo: cab.indexOf("CÓDIGO"),
    descricao: cab.indexOf("DESCRIÇÃO"),
    semIpi: cab.indexOf("UNITÁRIO"),
    peso: cab.indexOf("PESO"),
    ipi: cab.indexOf("IPI"),
    // "UNITÁRIO C/IPI" de água: a coluna marcada ÁGUA na linha de cima, ou a primeira "UNITÁRIO C/IPI".
    agua: acima.indexOf("ÁGUA") >= 0 ? acima.indexOf("ÁGUA") : cab.indexOf("UNITÁRIO C/IPI"),
    esgoto: acima.indexOf("ESGOTO"),
  };
  if (col.codigo < 0 || col.descricao < 0 || col.semIpi < 0 || col.ipi < 0 || col.agua < 0) {
    throw new Error("Colunas obrigatórias da tabela Angolini não encontradas (CÓDIGO, DESCRIÇÃO, UNITÁRIO, IPI, UNITÁRIO C/IPI).");
  }

  // Data: "TABELA CONEXÕES - SETEMBRO 2026" no topo, ou informada.
  const MESES = ["JANEIRO", "FEVEREIRO", "MARÇO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];
  let emitida = op.emitidaEm ?? null;
  if (!emitida) {
    for (const l of linhas.slice(0, iCab)) {
      for (const c of l) {
        const m = new RegExp(`(${MESES.join("|")})\\s+(\\d{4})`).exec(norm(c));
        if (m) emitida = `${m[2]}-${String(MESES.indexOf(m[1]!) + 1).padStart(2, "0")}-01`;
        const d = !emitida ? dataIso(c) : null;
        if (d) emitida = d;
      }
    }
  }
  if (!emitida) throw new Error("Não encontrei a data (mês/ano) da tabela Angolini.");

  const itens = new Map<string, ItemAngolini>();
  let grupoAtual: number | null = null;
  let base = "";
  linhas.slice(iCab + 1).forEach((l, k) => {
    const linha = iCab + 2 + k;
    const cod = numero(l[col.codigo]);
    const bruto = String(l[col.descricao] ?? "");
    if (cod === null || !bruto.trim()) return; // separadores
    const grupo = Math.trunc(cod);
    let descricao: string;
    if (grupo !== grupoAtual) {
      grupoAtual = grupo;
      base = espacos(bruto);
      descricao = base;
    } else {
      const r = montarDescricao(base, bruto);
      descricao = r.descricao;
      if (r.novaBase) base = r.descricao;
    }
    const codigo = codigoAngolini(cod);
    const sem = numero(l[col.semIpi]);
    const ipi = percentual(l[col.ipi]);
    const com = numero(l[col.agua]);
    const comEsgoto = col.esgoto >= 0 ? numero(l[col.esgoto]) : null;
    if (sem === null || ipi === null || com === null || sem <= 0 || com <= 0) {
      return void rejeitadas.push({ linha, motivo: `código ${codigo} (${descricao}): sem preço` });
    }
    if (itens.has(codigo)) return void avisos.push(`Código ${codigo} repetido; valeu a primeira linha.`);
    itens.set(codigo, {
      codigo,
      item_tabela: null,
      grupo: String(grupo),
      figura: null,
      descricao,
      usina: null,
      aplicacao: null,
      ncm: null,
      unidade: "UN",
      peso: numero(l[col.peso]),
      icms: null,
      ipi,
      preco_sem_ipi: r4(sem),
      preco_com_ipi: r4(com),
      preco_sem_ipi_esgoto: comEsgoto && comEsgoto > 0 ? r4(comEsgoto / (1 + ipi)) : null,
      preco_com_ipi_esgoto: comEsgoto && comEsgoto > 0 ? r4(comEsgoto) : null,
    });
  });
  if (!itens.size) throw new Error("A tabela Angolini não tem nenhum item válido.");

  return {
    meta: {
      marca: "ANGOLINI",
      modalidade: op.modalidade ?? "FOB",
      emitida_em: emitida,
      registro: op.registro ?? "",
      validade: null,
      condicao_pagamento: null,
      condicao_entrega: null,
      arquivo: op.arquivo ?? null,
    },
    itens: [...itens.values()],
    avisos,
    rejeitadas,
  };
}
