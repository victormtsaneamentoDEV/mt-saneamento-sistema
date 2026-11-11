/**
 * Itens da tabela com código XP ou SP (ex.: TJGSXP, TFF.16_SP, C45JGS_NG_XP, RFF.10/16XPMI) ficam escondidos
 * no orçamento e em Mais → Tabelas — pedido do Victor em 11/11/2026. Os dados continuam no banco.
 * Uso: `.not("descricao", "imatch", CODIGO_XP_SP)`. Não pega "ÁGUAS PLUVIAIS" (SP no meio da palavra).
 */
export const CODIGO_XP_SP = "(xp|sp)(mi)?(_|[[:space:]]|$)";
