/**
 * De qual tabela sai o custo das conexões: PAM até DN 300, Angolini acima. Victor, 02/12/2026 ("curva, tê e redução de DN
 * até 300 pegar custo da tabela da PAM atual, acima de 300 Angolini") e 07/12/2026 ("conexões acima de 300 é Angolini").
 * Exceções (Victor, 09/12/2026): carretel, placa e adaptador sempre Angolini; Ultraquick/Ultralink/Ultra PEAD sempre PAM.
 * Vale para a tabela e para o item do estoque. Outros itens (válvula, tubo, flange avulso, colar, anel…): null.
 */
const SEM_ACENTO = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/**
 * Conexão de ferro fundido: curva, tê, redução, cruzeta, junção, luva, extremidade, cap, carretel, adaptador, placa
 * (PAM "CURVA-FLS", "TÊ-BOL", "EXTRE-FL-BOL", "LUVA-DE-CORRER"; Angolini "CURVA 90' FD", "TE FD", "CAP.C/BOLSA"…).
 */
export function ehConexao(descricao: string): boolean {
  return /^(curva|te[\s-]|reduc|cruzeta|juncao|luva|extre|cap[\s.-]|carretel|adaptador|adp\s|placa)/.test(SEM_ACENTO(descricao));
}

/** DN principal: o número depois de "DN" ou, sem "DN", o primeiro dos números do fim ("TÊ-BOL TJGS 300 150" → 300). */
export function dnPrincipal(descricao: string): number | null {
  const d = SEM_ACENTO(descricao);
  const comDn = d.match(/\bdn\.?\s*(\d{2,4})\b/);
  if (comDn) return Number(comDn[1]);
  const fim = d.match(/\s(\d{2,4})(?:\s+\d{2,4})*\s*$/);
  return fim ? Number(fim[1]) : null;
}

/** Marca de onde vem o custo: "PAM" (DN ≤ 300), "ANGOLINI" (DN > 300) ou null (sem regra). */
export function marcaDoCusto(descricao: string): "PAM" | "ANGOLINI" | null {
  const d = SEM_ACENTO(descricao);
  // Victor, 09/12/2026: Ultraquick/Ultralink (e o Ultra PEAD, mesma família) só PAM; carretel, placa e os demais
  // adaptadores só Angolini, em qualquer DN.
  if (/ultra\s*(quick|link|pead)/.test(d)) return "PAM";
  if (/^(carretel|placa|adaptador|adp\s)/.test(d)) return "ANGOLINI";
  if (!ehConexao(descricao)) return null;
  const dn = dnPrincipal(descricao);
  if (dn === null) return null;
  return dn <= 300 ? "PAM" : "ANGOLINI";
}
