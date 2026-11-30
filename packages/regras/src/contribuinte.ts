/**
 * Contribuinte de ICMS pela IE (Victor, 30/11/2026: sem IE = não contribuinte). Igual à função do banco
 * `contribuinte_pela_ie` (migração 74): órgão público → não; IE com 8+ dígitos → sim; resto (sem IE, "ISENTO") → não.
 */
const ORGAO_PUBLICO =
  /(PREFEITURA|MUNICIPIO|MUNICÍPIO|CAMARA MUNICIPAL|SECRETARIA|GOVERNO|ESTADO DE|SAAE|DAE |DAAE|AUTARQUIA|FUNDO MUNICIPAL|CONSORCIO INTERMUNICIPAL|SERVICO AUTONOMO|SERVIÇO AUTÔNOMO|UNIVERSIDADE FEDERAL|INSTITUTO FEDERAL|TRIBUNAL|MINISTERIO|EXERCITO|FUNDACAO MUNICIPAL)/i;

export function contribuintePelaIe(ie: string | null | undefined, razaoSocial: string | null | undefined): boolean {
  if (ORGAO_PUBLICO.test(razaoSocial ?? "")) return false;
  return (ie ?? "").replace(/\D/g, "").length >= 8;
}
