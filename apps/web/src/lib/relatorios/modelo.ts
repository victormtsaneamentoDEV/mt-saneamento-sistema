/**
 * Formato único dos relatórios: colunas + grupos (com subtotal) + total geral.
 * O mesmo objeto vira PDF (paisagem) ou Excel — os totais são calculados uma vez só, aqui,
 * para o PDF, o Excel e o painel baterem.
 */
import { arredondar2 } from "@mt-saneamento/regras";

export type TipoColuna = "texto" | "qtd" | "inteiro" | "moeda" | "data" | "percentual";

export interface Coluna {
  chave: string;
  rotulo: string;
  tipo: TipoColuna;
  /** Peso da largura no PDF (proporcional). */
  peso: number;
  /** Soma no subtotal e no total. */
  somar?: boolean;
}

export type Valor = string | number | null;
export type Linha = Record<string, Valor>;

export interface Grupo {
  titulo?: string;
  linhas: Linha[];
  subtotal?: Linha;
}

export interface Relatorio {
  titulo: string;
  /** Filtros usados, em texto ("Categoria: TUBOS · Só com saldo"). */
  filtros: string[];
  colunas: Coluna[];
  grupos: Grupo[];
  total?: Linha;
  /** Linhas de rodapé (explicações, fórmulas usadas). */
  notas?: string[];
  geradoEm: Date;
  geradoPor: string;
  /** Nome do arquivo sem extensão. */
  arquivo: string;
}

function somar(colunas: Coluna[], linhas: Linha[]): Linha {
  const r: Linha = {};
  for (const c of colunas) {
    if (!c.somar) continue;
    const nums = linhas.map((l) => l[c.chave]).filter((v): v is number => typeof v === "number");
    if (!nums.length) {
      r[c.chave] = null; // nada para somar (ex.: categoria sem custo): fica em branco, não "R$ 0,00"
      continue;
    }
    const s = nums.reduce((a, v) => a + v, 0);
    r[c.chave] = c.tipo === "moeda" ? arredondar2(s) : Math.round(s * 1e6) / 1e6;
  }
  return r;
}

/** Agrupa as linhas por uma chave (na ordem em que aparecem) e calcula subtotais e total. */
export function montarRelatorio(
  base: Omit<Relatorio, "grupos" | "total">,
  linhas: Linha[],
  opcoes: { agruparPor?: string; rotuloGrupo?: (chave: string) => string; semTotal?: boolean } = {},
): Relatorio {
  let grupos: Grupo[];
  if (opcoes.agruparPor) {
    const mapa = new Map<string, Linha[]>();
    for (const l of linhas) {
      const k = String(l[opcoes.agruparPor] ?? "—");
      const lista = mapa.get(k);
      if (lista) lista.push(l);
      else mapa.set(k, [l]);
    }
    grupos = [...mapa.entries()].map(([k, ls]) => ({
      titulo: opcoes.rotuloGrupo ? opcoes.rotuloGrupo(k) : k,
      linhas: ls,
      subtotal: base.colunas.some((c) => c.somar) ? somar(base.colunas, ls) : undefined,
    }));
  } else {
    grupos = [{ linhas }];
  }
  const total = opcoes.semTotal || !base.colunas.some((c) => c.somar) ? undefined : somar(base.colunas, linhas);
  return { ...base, grupos, total };
}

export function quantidadeLinhas(r: Relatorio): number {
  return r.grupos.reduce((a, g) => a + g.linhas.length, 0);
}

/* ------------------------------------------------ Formatação (pt-BR) ------------------------------------------------ */

const MOEDA = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const QTD = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });
const INT = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const PCT = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

export function formatarValor(v: Valor, tipo: TipoColuna): string {
  if (v === null || v === undefined || v === "") return "";
  if (typeof v === "string") {
    if (tipo === "data" && /^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10).split("-").reverse().join("/");
    return v;
  }
  switch (tipo) {
    case "moeda":
      return MOEDA.format(v).replace(/ /g, " ");
    case "inteiro":
      return INT.format(v);
    case "percentual":
      return PCT.format(v);
    case "qtd":
      return QTD.format(v);
    default:
      return String(v);
  }
}

/** "10/11/2026 14:05" no fuso de Cuiabá. */
export function dataHoraCuiaba(d: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Cuiaba",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

/** Nome de arquivo seguro: "Estoque por categoria 10.11.2026". */
export function nomeArquivo(titulo: string, d: Date): string {
  const dia = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", day: "2-digit", month: "2-digit", year: "numeric" })
    .format(d)
    .replace(/\//g, ".");
  return `${titulo} ${dia}`.replace(/[\\/:*?"<>|]/g, "-");
}
