/**
 * Documentos da empresa para licitação (Victor, 10/12/2026). Catálogo pela Lei 14.133 (habilitação jurídica, fiscal/
 * trabalhista, econômico-financeira e técnica) + cadastros. `dias` = quanto a certidão costuma valer (só sugestão:
 * vale a data impressa no documento). Sempre conferir o que cada edital pede.
 */

export const GRUPOS = {
  JURIDICA: "1. Habilitação jurídica",
  FISCAL: "2. Fiscal, social e trabalhista",
  ECONOMICA: "3. Econômico-financeira",
  TECNICA: "4. Técnica",
  DECLARACAO: "5. Declarações",
  CADASTRO: "6. Cadastros e certificado digital",
} as const;
export type Grupo = keyof typeof GRUPOS;

export interface TipoDocumento {
  grupo: Grupo;
  nome: string;
  dias?: number;
  /** Pode ter vários (ex.: atestados). */
  varios?: boolean;
  dica?: string;
}

export const TIPOS_DOCUMENTO = {
  contrato_social: { grupo: "JURIDICA", nome: "Contrato social consolidado (com alterações)" },
  cartao_cnpj: { grupo: "JURIDICA", nome: "Cartão CNPJ", dias: 90, dica: "Tirar na Receita; muitos editais pedem atualizado." },
  documentos_socios: { grupo: "JURIDICA", nome: "RG e CPF dos sócios", varios: true },
  procuracao: { grupo: "JURIDICA", nome: "Procuração do representante", varios: true, dica: "Só se quem assina não é sócio." },
  cnd_federal: { grupo: "FISCAL", nome: "CND federal (Receita/PGFN, inclui INSS)", dias: 180 },
  cnd_estadual: { grupo: "FISCAL", nome: "CND estadual (SEFAZ-MT)", dias: 60 },
  divida_ativa_estadual: { grupo: "FISCAL", nome: "Certidão de dívida ativa estadual (PGE-MT)", dias: 60 },
  cnd_municipal: { grupo: "FISCAL", nome: "CND municipal (Cuiabá)", dias: 60 },
  crf_fgts: { grupo: "FISCAL", nome: "Certificado de regularidade do FGTS (CRF)", dias: 30 },
  cndt: { grupo: "FISCAL", nome: "Certidão negativa de débitos trabalhistas (CNDT/TST)", dias: 180 },
  inscricao_estadual: { grupo: "FISCAL", nome: "Comprovante de inscrição estadual" },
  inscricao_municipal: { grupo: "FISCAL", nome: "Inscrição municipal / alvará de funcionamento", dias: 365 },
  balanco: { grupo: "ECONOMICA", nome: "Balanço patrimonial e DRE (últimos 2 exercícios)", dias: 365, varios: true, dica: "Com os índices de liquidez (LG, SG, LC) maiores que 1." },
  certidao_falencia: { grupo: "ECONOMICA", nome: "Certidão negativa de falência e recuperação judicial (TJ-MT)", dias: 90 },
  atestado: { grupo: "TECNICA", nome: "Atestado de capacidade técnica", varios: true, dica: "Pedir a clientes que já compraram tubos/conexões de ferro dúctil." },
  homologacao_sabesp: { grupo: "TECNICA", nome: "Homologação Sabesp" },
  carta_pam: { grupo: "TECNICA", nome: "Carta de distribuidor autorizado PAM Saint-Gobain", dias: 365 },
  catalogo: { grupo: "TECNICA", nome: "Catálogo / ficha técnica", varios: true },
  certificado_norma: { grupo: "TECNICA", nome: "Certificado de conformidade (norma ABNT/ISO)", varios: true, dica: "Ex.: NBR 7675 (tubos e conexões de ferro dúctil)." },
  licenca_ambiental: { grupo: "TECNICA", nome: "Licença ambiental da fábrica (SEMA-MT)", dias: 365 },
  registro_crea: { grupo: "TECNICA", nome: "Registro no CREA e responsável técnico", dias: 365 },
  declaracoes: { grupo: "DECLARACAO", nome: "Declarações (menor, PcD, fato impeditivo…)", varios: true, dica: "Usar sempre o modelo do edital." },
  sicaf: { grupo: "CADASTRO", nome: "SICAF (cadastro federal)", dias: 365 },
  caufesp: { grupo: "CADASTRO", nome: "CAUFESP (São Paulo)", dias: 365 },
  certificado_digital: { grupo: "CADASTRO", nome: "Certificado digital e-CNPJ", dias: 365 },
  outro: { grupo: "CADASTRO", nome: "Outro documento", varios: true },
} as const satisfies Record<string, TipoDocumento>;
export type ChaveDocumento = keyof typeof TIPOS_DOCUMENTO;

export const ehChaveDocumento = (v: string): v is ChaveDocumento => v in TIPOS_DOCUMENTO;

/** Hoje em Cuiabá (AAAA-MM-DD). */
export function hojeCuiaba(): string {
  return new Date(Date.now() - 4 * 3_600_000).toISOString().slice(0, 10);
}

export type Situacao = "valido" | "vencendo" | "vencido" | "sem_validade";

/** Vencendo = até 15 dias (o mesmo prazo do aviso no celular). */
export function situacaoDocumento(validade: string | null | undefined, hoje = hojeCuiaba()): Situacao {
  if (!validade) return "sem_validade";
  if (validade < hoje) return "vencido";
  const dias = Math.round((Date.parse(validade) - Date.parse(hoje)) / 86_400_000);
  return dias <= 15 ? "vencendo" : "valido";
}

/** Nome do arquivo dentro do zip: "2. Fiscal - CND federal - val 2027-03-01.pdf" (sem caracteres que quebram). */
export function nomeNoPacote(grupo: string, nome: string, validade: string | null, extensao: string, n: number): string {
  const limpo = (t: string) => t.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
  return `${limpo(grupo)}/${String(n).padStart(2, "0")} ${limpo(nome).slice(0, 80)}${validade ? ` - validade ${validade.split("-").reverse().join("-")}` : ""}.${extensao}`;
}

/** Lista de conferência padrão da licitação (dá para acrescentar/tirar itens em cada uma). */
export const CHECKLIST_PADRAO = [
  "Ler o edital inteiro e os anexos (prazo, local de entrega, amostra, garantia, forma de pagamento)",
  "Conferir os itens: DN, PN, tipo de junta, revestimento, norma",
  "Levantar custo (PAM/Angolini/estoque/fábrica) e frete até o local",
  "Montar a proposta no sistema (orçamento) e definir o preço mínimo para os lances",
  "Documentos de habilitação válidos (baixar o pacote)",
  "Atestados de capacidade técnica pedidos no edital",
  "Declarações no modelo do edital, assinadas",
  "Catálogos, fichas técnicas e certificados dos produtos",
  "Cadastrar a proposta no portal antes do prazo",
  "Disputa (lances) e envio da proposta ajustada / documentos depois",
];

export const ANDAMENTOS = {
  ANALISE: "Analisando o edital",
  PREPARANDO: "Preparando proposta e documentos",
  ENVIADA: "Proposta cadastrada no portal",
  DISPUTA: "Em disputa / habilitação",
  GANHOU: "Ganhamos",
  PERDEU: "Perdemos",
  DESISTIU: "Desistimos",
} as const;
export type Andamento = keyof typeof ANDAMENTOS;
export const ehAndamento = (v: string): v is Andamento => v in ANDAMENTOS;

/** Endereço do zip com os documentos válidos (download de arquivo, não é página). */
export const LINK_PACOTE = "/api/documentos/pacote";
