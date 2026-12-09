/**
 * Peça da tabela Angolini em PN 16 ou PN 25 (Victor, 10/12/2026). A tabela da Angolini é PN 10; para PN maior soma um
 * percentual sobre o custo da peça PN 10, pela quantidade de flanges:
 *
 * - Conexões PN 16 (acima de DN 300): 1 flange +20% · 2 flanges +25% · 3 flanges +30%.
 * - Conexões PN 25 (exceto DN 50 e 80): 1 flange +25% · 2 flanges +30% · 3 flanges +35%.
 * - Junta de desmontagem travada (JDTA) PN 16: DN 200 a 300 +10% · acima de 300 +30%.
 * - JDTA PN 25 (exceto DN 50 e 80): +50%.
 *
 * Fora dessas faixas (PN 16 até DN 300; PN 25 em DN 50/80; JDTA PN 16 abaixo de DN 200) o flange é o mesmo: +0%.
 * Peça com 4 flanges (cruzeta FFFF) usa a faixa de 3.
 */
import { dnPrincipal } from "./fonte-custo";

export type PnAngolini = 10 | 16 | 25;

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().trim();

/** Junta de desmontagem travada (Angolini "JUNTA DESM.TRAVADA AXIALMENTE PN10 FD DN 500"; PAM "JDTA"). */
export function ehJuntaDesmontagem(descricao: string): boolean {
  const d = semAcento(descricao);
  return /JUNTA[\s-]*DESM|JDTA/.test(d);
}

/**
 * Flanges da peça pela sigla da Angolini: FF = 2, FFF = 3, FFFF = 4, PF/BF/BBF/JMF = 1, EFJM = 1, flange cego = 1.
 * 0 = peça sem flange (bolsa, ponta, junta mecânica…).
 */
export function flangesDaPeca(descricao: string): number {
  const d = semAcento(descricao);
  if (/^FLANGE CEGO/.test(d)) return 1;
  for (const bruto of d.split(/\s+/)) {
    const t = (bruto ?? "").replace(/[\d.,/]+$/, "");
    if (t === "EFJM") return 1;
    const m = t.match(/^(?:PB|BBB|BB|B|P|JM)?(F{1,4})$/);
    if (m?.[1]) return m[1].length;
  }
  return 0;
}

/** Troca o "10" da sigla/PN pela PN pedida ("FF10" → "FF16", "PN10" → "PN16"); sem sigla, acrescenta " PN 16". */
export function descricaoComPn(descricao: string, pn: PnAngolini): string {
  if (pn === 10) return descricao;
  let trocou = false;
  const nova = descricao.replace(/\b(F{1,4}|PF|BF|BBF|JMF|PN\s?)10\b/g, (_, sigla: string) => {
    trocou = true;
    return `${sigla}${pn}`;
  });
  return trocou ? nova : `${descricao} PN ${pn}`;
}

/**
 * Percentual a somar no custo da peça Angolini (PN 10) para a PN pedida, e a descrição com a PN.
 * Erro quando a peça não tem flange (PN não se aplica).
 */
export function acrescimoPnAngolini(
  descricao: string,
  pn: PnAngolini,
): { percentual: number; descricao: string } | { erro: string } {
  if (pn === 10) return { percentual: 0, descricao };
  const dn = dnPrincipal(descricao);
  if (dn === null) return { erro: "Não achei o DN da peça para aplicar a PN." };
  let percentual: number;
  if (ehJuntaDesmontagem(descricao)) {
    if (pn === 16) percentual = dn > 300 ? 30 : dn >= 200 ? 10 : 0;
    else percentual = dn === 50 || dn === 80 ? 0 : 50;
  } else {
    const fl = Math.min(flangesDaPeca(descricao), 3);
    if (fl === 0) return { erro: "Peça sem flange: a PN não se aplica." };
    if (pn === 16) percentual = dn > 300 ? ([20, 25, 30][fl - 1] ?? 30) : 0;
    else percentual = dn === 50 || dn === 80 ? 0 : ([25, 30, 35][fl - 1] ?? 35);
  }
  return { percentual, descricao: descricaoComPn(descricao, pn) };
}
