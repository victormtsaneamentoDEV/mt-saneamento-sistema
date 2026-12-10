/** Prospecção de compradores (Victor, 10/12/2026): nomes das situações/tipos e o e-mail de apresentação. */

export const TIPOS = {
  COMPANHIA: "Companhia estadual",
  MUNICIPAL: "Serviço municipal (SAAE/DAE)",
  CONCESSIONARIA: "Concessionária privada",
  CONSTRUTORA: "Construtora / engenharia",
  OUTRO: "Outro",
} as const;
export type TipoProspeccao = keyof typeof TIPOS;

/** Na ordem do caminho: a contatar → … → fornecendo; "sem interesse" fica no fim. */
export const SITUACOES = {
  A_CONTATAR: "A contatar",
  CONTATADO: "Contatado",
  CADASTRO_ANDAMENTO: "Cadastro em andamento",
  CADASTRADO: "Cadastrado como fornecedor",
  HOMOLOGADO: "Homologado",
  FORNECENDO: "Já fornecemos",
  SEM_INTERESSE: "Sem interesse",
} as const;
export type SituacaoProspeccao = keyof typeof SITUACOES;

/** Filtro "de onde veio" (captação automática do PNCP, 10/12/2026). */
export const ORIGENS = { "": "Todos", AUTO: "Captados sozinhos (PNCP)", MANUAL: "Cadastrados à mão" } as const;
export const NOME_ORIGEM: Record<string, string> = {
  MANUAL: "Cadastrado à mão",
  PNCP_COMPRADOR: "Captado do PNCP: comprou tubo/conexão/válvula de ferro",
  PNCP_CONSTRUTORA: "Captada do PNCP: ganhou obra de rede de água/esgoto",
};
export function filtroOrigem(origem: "AUTO" | "MANUAL"): string[] {
  return origem === "AUTO" ? ["PNCP_COMPRADOR", "PNCP_CONSTRUTORA"] : ["MANUAL"];
}

/** Endereço público do catálogo (vai no e-mail de apresentação). */
export const LINK_CATALOGO = `${process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://mt-saneamento-sistema.vercel.app"}/catalogo`;

export const TIPOS_CONTATO = {
  EMAIL: "E-mail",
  LIGACAO: "Ligação",
  WHATSAPP: "WhatsApp",
  REUNIAO: "Reunião",
  VISITA: "Visita",
  CADASTRO: "Cadastro no portal",
  OUTRO: "Outro",
} as const;
export type TipoContato = keyof typeof TIPOS_CONTATO;

export const ehTipo = (v: string): v is TipoProspeccao => v in TIPOS;
export const ehSituacao = (v: string): v is SituacaoProspeccao => v in SITUACOES;
export const ehTipoContato = (v: string): v is TipoContato => v in TIPOS_CONTATO;

export interface Remetente {
  nome: string;
  celular?: string | null;
  email?: string | null;
}

/**
 * E-mail de apresentação para o setor de compras/suprimentos (abre no e-mail de quem envia; texto da pesquisa do chefe,
 * ajustado ao que a MT é de fato: fábrica de tubos flangeados, distribuidora PAM com estoque, homologada Sabesp).
 */
export function emailApresentacao(remetente: Remetente): { assunto: string; corpo: string } {
  const assinatura = [remetente.nome, "MT Saneamento — V E Gomes Araújo Ltda", "Cuiabá-MT", remetente.celular, remetente.email, "www.mtsaneamento.com.br"]
    .filter(Boolean)
    .join("\n");
  return {
    assunto: "Apresentação comercial e cadastro de fornecedor — MT Saneamento (ferro fundido dúctil / PAM Saint-Gobain)",
    corpo: `Prezados,

Gostaríamos de apresentar a MT Saneamento, de Cuiabá-MT, fabricante de tubos flangeados e peças especiais em ferro fundido dúctil e distribuidora da linha PAM Saint-Gobain, com estoque próprio.

Somos homologados pela Sabesp e atendemos companhias de saneamento, serviços municipais de água e esgoto, concessionárias e construtoras com:
- tubos de ferro fundido dúctil (ponta e bolsa e flangeados), DN 80 a 700;
- conexões flangeadas e de bolsa (curvas, tês, reduções, luvas, extremidades, carretéis);
- válvulas (gaveta, borboleta, retenção, ventosas) e acessórios;
- tubos flangeados e peças especiais fabricados sob encomenda.

Temos interesse em participar dos processos de compra de vocês (licitações e cotações) e em fazer ou atualizar nosso cadastro de fornecedor. Poderiam nos indicar o contato do setor de compras/suprimentos e as orientações para o cadastro?

Nosso catálogo de produtos: ${LINK_CATALOGO}

Ficamos à disposição para enviar apresentação institucional, catálogo técnico e documentos de homologação.

Atenciosamente,
${assinatura}`,
  };
}

/** Link mailto (o e-mail abre pronto no programa de e-mail de quem clicou). */
export function linkEmail(para: string, assunto: string, corpo: string): string {
  return `mailto:${encodeURIComponent(para)}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
}

/** "2026-12-16" → "16/12/2026". */
export function dataCurta(iso: string | null | undefined): string {
  return iso ? iso.slice(0, 10).split("-").reverse().join("/") : "";
}
