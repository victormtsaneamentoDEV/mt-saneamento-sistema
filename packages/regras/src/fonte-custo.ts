/**
 * De qual tabela sai o custo de curvas, tês e reduções (Victor, 02/12/2026): "curva, tê e redução de DN até 300 pegar
 * custo da tabela da PAM atual, acima de 300 Angolini". Outros itens: qualquer tabela (null).
 */
const SEM_ACENTO = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Curva, tê ou redução (PAM "CURVA-FLS", "TÊ-BOL", "REDUÇÃO-PTA-BOL"; Angolini "CURVA 90' FD", "TE FD", "REDUCAO PB"). */
export function ehCurvaTeReducao(descricao: string): boolean {
  return /^(curva|te[\s-]|reduc)/.test(SEM_ACENTO(descricao));
}

/** DN principal: o número depois de "DN" ou, sem "DN", o primeiro dos números do fim ("TÊ-BOL TJGS 300 150" → 300). */
export function dnPrincipal(descricao: string): number | null {
  const d = SEM_ACENTO(descricao);
  const comDn = d.match(/\bdn\s*(\d{2,4})\b/);
  if (comDn) return Number(comDn[1]);
  const fim = d.match(/\s(\d{2,4})(?:\s+\d{2,4})*\s*$/);
  return fim ? Number(fim[1]) : null;
}

/** Marca de onde vem o custo: "PAM" (DN ≤ 300), "ANGOLINI" (DN > 300) ou null (sem regra). */
export function marcaDoCusto(descricao: string): "PAM" | "ANGOLINI" | null {
  if (!ehCurvaTeReducao(descricao)) return null;
  const dn = dnPrincipal(descricao);
  if (dn === null) return null;
  return dn <= 300 ? "PAM" : "ANGOLINI";
}
