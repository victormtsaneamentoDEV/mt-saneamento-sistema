/**
 * Leitor da tabela de preços que a PAM envia (arquivo "TP GOMES ARAÚJO E CIA … CIF-MT / FOB-MT").
 * Função pura sobre as linhas da planilha: serve para o importador de linha de comando e para o site.
 */

export type Modalidade = "CIF" | "FOB";

export interface MetaTabela {
  marca: "PAM";
  modalidade: Modalidade;
  /** AAAA-MM-DD */
  emitida_em: string;
  registro: string;
  validade: string | null;
  condicao_pagamento: string | null;
  condicao_entrega: string | null;
  arquivo: string | null;
}

export interface ItemTabela {
  codigo: string;
  item_tabela: number | null;
  grupo: string | null;
  figura: string | null;
  descricao: string;
  usina: string | null;
  aplicacao: string | null;
  ncm: string | null;
  unidade: "UN" | "M";
  peso: number | null;
  /** fração: 0,07 = 7% */
  icms: number | null;
  /** fração: 0,0325 = 3,25% */
  ipi: number;
  preco_sem_ipi: number;
  preco_com_ipi: number;
}

export interface ResultadoTabela {
  meta: MetaTabela;
  itens: ItemTabela[];
  avisos: string[];
  rejeitadas: Array<{ linha: number; motivo: string }>;
}

export interface OpcoesTabela {
  arquivo?: string;
  /** Para abas antigas sem cabeçalho de metadados. */
  emitidaEm?: string;
  modalidade?: Modalidade;
  registro?: string;
}

const COLUNAS = {
  item: ["ITEM"],
  grupo: ["DESCRIÇÃO SAP", "DESCRICAO SAP"],
  figura: ["FIGURA SAP"],
  codigo: ["CÓD SAP", "COD SAP", "CÓDIGO SAP"],
  usina: ["USINA"],
  aplicacao: ["APLICAÇÃO", "APLICACAO"],
  ncm: ["NCM"],
  unidade: ["UNID", "UN", "UNIDADE"],
  peso: ["PESO UNIT", "PESO"],
  icms: ["ICMS %", "ICMS"],
  ipi: ["IPI %", "IPI"],
  semIpi: ["R$ UNIT S/ IPI", "R$ UNIT S/IPI"],
  comIpi: ["R$ UNIT C/ IPI", "R$ UNIT C/IPI"],
} as const;

const norm = (v: unknown) =>
  String(v ?? "")
    .toUpperCase()
    .replace(/\s+/g, " ")
    .trim();

function texto(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/\s+/g, " ").trim();
  return s === "" ? null : s;
}

function numero(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v.trim().replace(/\./g, "").replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** Data em AAAA-MM-DD; aceita Date, "31-12-2026", "31/12/2026" ou número serial do Excel. */
export function dataIso(v: unknown): string | null {
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toISOString().slice(0, 10);
  if (typeof v === "number" && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + v * 86400000).toISOString().slice(0, 10);
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(String(v ?? "").trim());
  if (m) {
    const ano = m[3]!.length === 2 ? `20${m[3]}` : m[3]!;
    return `${ano}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
  }
  return null;
}

/** Percentual da tabela (3,25) → fração (0,0325). Aceita também 0,0325. */
export function percentual(v: unknown): number | null {
  const n = numero(v);
  if (n === null) return null;
  return n > 1 ? Math.round(n * 1e4) / 1e6 : n;
}

export function lerTabelaPam(linhas: unknown[][], op: OpcoesTabela = {}): ResultadoTabela {
  const avisos: string[] = [];
  const rejeitadas: ResultadoTabela["rejeitadas"] = [];

  // 1) Cabeçalho da tabela: a linha que tem "DESCRIÇÃO SAP" e "CÓD SAP".
  const iCab = linhas.findIndex((l) => l.some((c) => COLUNAS.grupo.includes(norm(c) as never)) && l.some((c) => COLUNAS.codigo.includes(norm(c) as never)));
  if (iCab < 0) throw new Error('Não encontrei o cabeçalho da tabela (colunas "DESCRIÇÃO SAP" e "CÓD SAP"). É mesmo uma tabela da PAM?');
  const cab = linhas[iCab]!.map(norm);
  const col = {} as Record<keyof typeof COLUNAS, number>;
  for (const [k, nomes] of Object.entries(COLUNAS) as Array<[keyof typeof COLUNAS, readonly string[]]>) {
    col[k] = cab.findIndex((c) => nomes.includes(c));
  }
  for (const k of ["codigo", "grupo", "unidade", "ipi", "semIpi", "comIpi"] as const) {
    if (col[k] < 0) throw new Error(`Coluna obrigatória não encontrada: ${COLUNAS[k][0]}`);
  }

  // 2) Metadados (acima do cabeçalho): "Rótulo:" seguido do valor na mesma linha.
  const meta: Record<string, unknown> = {};
  for (const l of linhas.slice(0, iCab)) {
    const cel = l.map((c, i) => [i, c] as const).filter(([, c]) => c !== null && c !== undefined && String(c).trim() !== "");
    for (let j = 0; j < cel.length - 1; j++) {
      const rot = norm(cel[j]![1]);
      if (rot.endsWith(":") || rot.startsWith("Nº REGISTRO")) meta[rot.replace(/:$/, "")] = cel[j + 1]![1];
    }
  }
  const entrega = texto(meta["CONDIÇÃO DE ENTREGA"]);
  const modalidade: Modalidade | null =
    op.modalidade ?? (entrega ? (/FOB/i.test(entrega) ? "FOB" : "CIF") : op.arquivo && /FOB/i.test(op.arquivo) ? "FOB" : op.arquivo && /CIF/i.test(op.arquivo) ? "CIF" : null);
  const emitida = op.emitidaEm ?? dataIso(meta["DATA EMISSÃO TABELA"]);
  if (!modalidade) throw new Error("Não consegui saber se a tabela é CIF ou FOB.");
  if (!emitida) throw new Error("Não encontrei a data de emissão da tabela.");
  const registroMeta = Object.entries(meta).find(([k]) => k.startsWith("Nº REGISTRO"))?.[1];

  // 3) Itens.
  const porCodigo = new Map<string, ItemTabela>();
  linhas.slice(iCab + 1).forEach((l, k) => {
    const linha = iCab + 2 + k;
    const codigo = texto(l[col.codigo]);
    if (!codigo) return; // linha vazia / rodapé
    const grupo = texto(l[col.grupo]);
    const figura = col.figura >= 0 ? texto(l[col.figura]) : null;
    const descricao = [grupo, figura].filter(Boolean).join(" ");
    const un = norm(l[col.unidade]);
    const unidade = un === "M" ? "M" : ["PEÇ", "PEC", "PÇ", "UN", "PC"].includes(un) ? "UN" : null;
    const ipi = percentual(l[col.ipi]);
    const sem = numero(l[col.semIpi]);
    const com = numero(l[col.comIpi]);
    if (!descricao) return void rejeitadas.push({ linha, motivo: `código ${codigo} sem descrição` });
    if (!unidade) return void rejeitadas.push({ linha, motivo: `código ${codigo}: unidade desconhecida "${un}"` });
    if (/consulta/i.test(String(l[col.comIpi] ?? "")) || /consulta/i.test(String(l[col.semIpi] ?? ""))) {
      return void rejeitadas.push({ linha, motivo: `código ${codigo}: "Sob Consulta" (sem preço na tabela)` });
    }
    if (ipi === null || sem === null || com === null || sem < 0 || com < 0) {
      return void rejeitadas.push({ linha, motivo: `código ${codigo}: preço ou IPI inválido` });
    }
    const item: ItemTabela = {
      codigo,
      item_tabela: col.item >= 0 ? numero(l[col.item]) : null,
      grupo,
      figura,
      descricao,
      usina: col.usina >= 0 ? texto(l[col.usina]) : null,
      aplicacao: col.aplicacao >= 0 ? texto(l[col.aplicacao]) : null,
      ncm: col.ncm >= 0 ? texto(l[col.ncm]) : null,
      unidade,
      peso: col.peso >= 0 ? numero(l[col.peso]) : null,
      icms: col.icms >= 0 ? percentual(l[col.icms]) : null,
      ipi,
      preco_sem_ipi: Math.round(sem * 1e4) / 1e4,
      preco_com_ipi: Math.round(com * 1e4) / 1e4,
    };
    const antes = porCodigo.get(codigo);
    if (antes) {
      if (antes.preco_com_ipi !== item.preco_com_ipi || antes.descricao !== item.descricao) {
        avisos.push(`Código ${codigo} aparece mais de uma vez com dados diferentes; valeu a primeira linha (${antes.descricao}, R$ ${antes.preco_com_ipi}).`);
      } else {
        avisos.push(`Código ${codigo} repetido na tabela (linhas iguais); importado uma vez.`);
      }
      return;
    }
    porCodigo.set(codigo, item);
  });

  if (!porCodigo.size) throw new Error("A tabela não tem nenhum item válido.");
  return {
    meta: {
      marca: "PAM",
      modalidade,
      emitida_em: emitida,
      registro: op.registro ?? texto(registroMeta) ?? "",
      validade: texto(meta["VALIDADE DESTA TABELA"]),
      condicao_pagamento: texto(meta["CONDIÇÃO DE PAGAMENTO"]),
      condicao_entrega: entrega,
      arquivo: op.arquivo ?? null,
    },
    itens: [...porCodigo.values()],
    avisos,
    rejeitadas,
  };
}
