/**
 * Tubos com flanges da ANGOLINI acima de DN 700 (Victor, 12/11/2026): calculados por metro, pela aba
 * "TUBOS - ANGOLINI Esgoto" da planilha comercial (linhas DN / PF / FF):
 *
 *   preço = R$ por metro × L (m) + flanges + usinagem × 1,3          (coluna E "PREÇO")
 *   custo = preço × 1,0325   (coluna I "PREÇO (R$) C/IPI": IPI 3,25% — Victor, 10/12/2026; antes era a coluna E, sem IPI)
 *   venda = custo × 1,6   (padrão desde 13/11/2026, pedido do Victor; a coluna M da planilha usa × 1,2)
 *
 * DN 700 é PAM (fabricação nossa). A planilha não tem custo de aba de vedação: tubo com aba acima de DN 700
 * precisa de cotação da Angolini.
 */
export const DNS_ANGOLINI = [800, 900, 1000, 1200] as const;
export const MULTIPLICADOR_TUBO_ANGOLINI = 1.6;
export const FATOR_USINAGEM_ANGOLINI = 1.3;
/** IPI do tubo Angolini (coluna I da planilha = coluna E × 1,0325). */
export const IPI_TUBO_ANGOLINI = 0.0325;

export interface CustoAngoliniDn {
  /** R$ por metro do tubo (coluna B da linha do DN). */
  metro: number;
  /** Flange-flange: 2 flanges (B) e usinagem (C). */
  ffFlanges: number;
  ffUsinagem: number;
  /** Flange-ponta: 1 flange (B) e usinagem (C). */
  pfFlanges: number;
  pfUsinagem: number;
}

/** Valores da planilha em 12/11/2026 (o sistema lê da configuração `tubos_angolini`; estes são o padrão). */
export const TUBOS_ANGOLINI_PADRAO: Record<number, CustoAngoliniDn> = {
  800: { metro: 6586, ffFlanges: 7229.072562503003, ffUsinagem: 1376.184016020001, pfFlanges: 3614.5362812515014, pfUsinagem: 688.0920080100005 },
  900: { metro: 7575, ffFlanges: 18693.94109838641, ffUsinagem: 1834.9120213600008, pfFlanges: 9347.856329693204, pfUsinagem: 917.4560106800004 },
  1000: { metro: 9106, ffFlanges: 19249.41263268761, ffUsinagem: 2293.6400267000013, pfFlanges: 9623.820535843804, pfUsinagem: 1146.8200133500006 },
  1200: { metro: 11434, ffFlanges: 28569.745282060412, ffUsinagem: 3669.8240427200017, pfFlanges: 14284.872641030206, pfUsinagem: 1834.9120213600008 },
};

export type ExtremidadesAngolini = "FLANGE_FLANGE" | "FLANGE_PONTA";

/** Preço sem IPI do tubo Angolini (coluna E da planilha), arredondado a 4 casas. */
export function custoTuboAngolini(
  extremidades: ExtremidadesAngolini,
  comprimentoMm: number,
  t: CustoAngoliniDn,
): number {
  const ff = extremidades === "FLANGE_FLANGE";
  const custo = (t.metro * comprimentoMm) / 1000 + (ff ? t.ffFlanges : t.pfFlanges) + (ff ? t.ffUsinagem : t.pfUsinagem) * FATOR_USINAGEM_ANGOLINI;
  return Math.round((custo + 1e-12) * 1e4) / 1e4;
}

/** Custo com IPI do tubo Angolini (coluna I = coluna E × 1,0325), arredondado a 4 casas. Vale no orçamento. */
export function custoTuboAngoliniComIpi(
  extremidades: ExtremidadesAngolini,
  comprimentoMm: number,
  t: CustoAngoliniDn,
): number {
  return Math.round(custoTuboAngolini(extremidades, comprimentoMm, t) * (1 + IPI_TUBO_ANGOLINI) * 1e4) / 1e4;
}

/** "TUBO FD K9 FF PN10 DN 900 L=1,20 M" / "TUBO FD K9 FLANGE E PONTA PN10 DN 900 L=1,00 M". */
export function descricaoTuboAngolini(extremidades: ExtremidadesAngolini, dn: number, comprimentoMm: number): string {
  const metros = (comprimentoMm / 1000).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  return `TUBO FD K9 ${extremidades === "FLANGE_FLANGE" ? "FF" : "FLANGE E PONTA"} PN10 DN ${dn} L=${metros} M`;
}
