import { desmembrarIpi, formatarDecimal, formatarMoeda, formatarNumeroProposta, nomeArquivoProposta, somarTotais, totalItem } from "@mt-saneamento/regras";

/** Dados fixos da empresa (oferente) que saem em toda proposta. */
export const EMPRESA = {
  razao: "V E GOMES ARAUJO LTDA",
  endereco: "Av. Fernando Corrêa da Costa, 6225",
  bairro: "Parque Ohara",
  cidade: "Cuiabá / MT",
  cep: "78080-300",
  telefone: "(65) 3634-3194",
  cnpj: "20.775.930/0001-24",
  ie: "13.551.216-6",
  email: "contato@mtsaneamento.com.br",
} as const;

/** Modelo único da MT (o vendedor muda pelo login). Mantido como tipo para compatibilidade com o banco. */
export type ModeloProposta = "MT_COMPLETO";

export interface ItemProposta {
  descricao: string;
  material: string;
  aplicacao: string;
  quantidade: number;
  unidade: string;
  aliquotaIpi: number;
  /** Preço unitário com IPI (reais inteiros, regra da MT). */
  precoComIpi: number;
  /** Coluna ENTREGA (DIAS): "10", "15", "IMEDIATO"… */
  entrega: string | null;
}

export interface DadosProposta {
  numero: number;
  versao: number;
  /** O que sai em "PROPOSTA Nº" e no nome do arquivo. */
  numeroExibido: string;
  /** AAAA-MM-DD */
  emitidoEm: string;
  vendedor: { nome: string; celular: string; email: string };
  finalidade: string;
  cliente: {
    nome: string;
    documento: string;
    ie: string;
    entregaLocal: string;
    obra: string;
    endereco: string;
    cidade: string;
    uf: string;
    contato: string;
    telefone: string;
    celular: string;
    email: string;
  };
  itens: ItemProposta[];
  prazoEntrega: string;
  condicaoPagamento: string;
  frete: string;
  impostos: string;
  validadeDias: number;
}

/** Linha da tabela já calculada (sem IPI, IPI unitário, total), igual às colunas do PDF. */
export interface LinhaCalculada extends ItemProposta {
  item: number;
  precoSemIpi: number;
  ipiUnitario: number;
  total: number;
}

export function calcularLinhas(itens: ItemProposta[]): { linhas: LinhaCalculada[]; total: number } {
  const linhas = itens.map((i, k) => {
    const { precoSemIpi, ipiUnitario } = desmembrarIpi(i.precoComIpi, i.aliquotaIpi);
    return { ...i, item: k + 1, precoSemIpi, ipiUnitario, total: totalItem(i.precoComIpi, i.quantidade) };
  });
  return { linhas, total: somarTotais(linhas.map((l) => l.total)) };
}

/** "2026-10-22" → "22/10/26" (como no modelo). */
export function dataCurta(iso: string): string {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a!.slice(-2)}`;
}

/** Data como Date ao meio-dia UTC (evita virar o dia em qualquer fuso). */
export function dataDoIso(iso: string): Date {
  return new Date(`${iso}T12:00:00Z`);
}

export function nomeArquivo(d: DadosProposta): string {
  return nomeArquivoProposta(d.cliente.nome || "SEM CLIENTE", d.numeroExibido, dataDoIso(d.emitidoEm));
}

export const fmt = {
  moeda: formatarMoeda,
  decimal: formatarDecimal,
  numero: formatarNumeroProposta,
  qtd: (n: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 }).format(n),
  /** IPI zero aparece como "-" (igual ao modelo da MVP). */
  ipi: (v: number) => (v === 0 ? "-" : formatarDecimal(v)),
};

/* ------------------------------------------------------------------------------------------------
 * Texto do PDF (pedido do Victor, 12/11/2026): tudo em MAIÚSCULAS e, na descrição dos itens, sem as
 * siglas DN e PN ("FLANGE PN 10 DN 150" → "FLANGE 10 150"). E-mails ficam como estão.
 * ---------------------------------------------------------------------------------------------- */
export const maiusculas = (s: string) => (s ?? "").toLocaleUpperCase("pt-BR");

/** Maiúsculas e sem "DN"/"PN" antes de número: "PN10/16/25 DN 800" → "10/16/25 800". */
export function descricaoParaPdf(s: string): string {
  return maiusculas(s)
    .replace(/\b(?:DN|PN)\s*(?=\d)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Dados da proposta prontos para o PDF (a tela continua com o texto original). */
export function paraPdf(d: DadosProposta): DadosProposta {
  const m = maiusculas;
  return {
    ...d,
    vendedor: { ...d.vendedor, nome: m(d.vendedor.nome) },
    finalidade: m(d.finalidade),
    cliente: {
      ...d.cliente,
      nome: m(d.cliente.nome),
      ie: m(d.cliente.ie),
      entregaLocal: m(d.cliente.entregaLocal),
      obra: m(d.cliente.obra),
      endereco: m(d.cliente.endereco),
      cidade: m(d.cliente.cidade),
      uf: m(d.cliente.uf),
      contato: m(d.cliente.contato),
    },
    itens: d.itens.map((i) => ({
      ...i,
      descricao: descricaoParaPdf(i.descricao),
      material: m(i.material),
      aplicacao: m(i.aplicacao),
      unidade: m(i.unidade),
      entrega: i.entrega === null ? null : m(i.entrega),
    })),
    prazoEntrega: m(d.prazoEntrega),
    condicaoPagamento: m(d.condicaoPagamento),
    frete: m(d.frete),
    impostos: m(d.impostos),
  };
}
