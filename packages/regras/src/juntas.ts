/**
 * Junta travada interna (JTI = anel de trava interna ATIEPDM) e externa (JTE = kit de trava externa KIT_JTE) da PAM,
 * marcável nos itens com bolsa JGS (Victor, 26/11/2026). Cada bolsa leva uma junta do DN dela; a junta entra no
 * orçamento como linha separada ("… p/ item N"). Aqui: quantas bolsas o item tem e de que DN.
 */
export type TipoJunta = "JTI" | "JTE";

export const NOME_JUNTA: Record<TipoJunta, string> = {
  JTI: "JUNTA TRAVADA INTERNA (JTI)",
  JTE: "JUNTA TRAVADA EXTERNA (JTE)",
};

/** Descrição na tabela PAM: "ANEL-DE-TRAVA-INTERN ATIEPDM 200" / "ANEL-DE-TRAVA-INTERN ATIEPDM_BR 250" / "KIT-DE-TRAV-EXT KIT_JTE 300". */
export function ehJuntaPam(tipo: TipoJunta, descricaoTabela: string, dn: number): boolean {
  const re = tipo === "JTI" ? /^ANEL-DE-TRAVA-INTERN ATIEPDM(_BR)? (\d+)$/ : /^KIT-DE-TRAV-EXT KIT_JTE (\d+)$/;
  const m = descricaoTabela.trim().match(re);
  return !!m && Number(m[m.length - 1]) === dn;
}

const DNS = new Set([50, 60, 75, 80, 100, 125, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000, 1100, 1200]);
const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();

/** DNs que aparecem na descrição, na ordem (ignora C90/C45, PN ".10/16", K9, "6 M", comprimento do tubo). */
export function dnsDaDescricao(descricao: string): number[] {
  const d = semAcento(descricao).replace(/\(.*?\)/g, " ");
  const out: number[] = [];
  for (const m of d.matchAll(/(?<![A-WYZ0-9./])(\d{2,4})(?![\d/])/g)) {
    const n = Number(m[1]);
    if (DNS.has(n)) out.push(n);
  }
  return out;
}

export interface JuntaDoItem {
  dn: number;
  /** Juntas por unidade do item (ou por barra, no tubo ponta-bolsa). */
  porPeca: number;
}

/** Bolsas JGS do item, por DN. Vazio = o item não tem bolsa JGS (sem a opção). */
export function bolsasDoItem(descricao: string, dnCadastro?: number | null): JuntaDoItem[] {
  const d = semAcento(descricao);
  if (/^(ANEL|JUNTA|KIT|PARAFUSO|ARRUELA|FLANGE AVULS)/.test(d)) return [];
  const temBolsa = /JGS|PONTA E BOLSA|FLANGE BOLSA|FL-BOL|-BOL\b|TUBINTK|PTA-BOL/.test(d);
  if (!temBolsa) return [];
  const dns = dnsDaDescricao(d);
  const dn1 = dnCadastro && DNS.has(dnCadastro) ? dnCadastro : dns[0];
  if (!dn1) return [];
  const dn2 = dns.find((x, i) => i > 0 && x !== dn1 && x < dn1) ?? (dns[1] === dn1 ? dn1 : undefined);
  const lista = (pares: Array<[number, number]>) => {
    const m = new Map<number, number>();
    for (const [dn, q] of pares) m.set(dn, (m.get(dn) ?? 0) + q);
    return [...m].map(([dn, porPeca]) => ({ dn, porPeca }));
  };
  // Tubo ponta-bolsa: 1 bolsa por barra.
  if (/^TUBO( PONTA E BOLSA|\s+(TK\d+JGS|TUBINTK\d))/.test(d) && !/^TUBO-(FB|FL|FP|CILIND)/.test(d)) return lista([[dn1, 1]]);
  // Flange-bolsa (extremidade, tubo FB/TFJGS): 1 bolsa.
  if (/FLANGE BOLSA|FL-BOL\b|EFJGS|TFJGS|^TUBO-FB|TFBAZ/.test(d) && !/^TE/.test(d)) return lista([[dn1, 1]]);
  if (/^TE/.test(d)) {
    // Tê com derivação flangeada (JGSF / TÊ-BOL-FL): 2 bolsas no DN principal.
    if (/JGSF|BOL-FL/.test(d)) return lista([[dn1, 2]]);
    return lista([[dn1, 2], [dn2 ?? dn1, 1]]);
  }
  if (/^CRUZETA/.test(d)) return lista([[dn1, 2], [dn2 ?? dn1, 2]]);
  if (/^CURVA/.test(d)) return lista([[dn1, 2]]);
  if (/^LUVA/.test(d)) return /JGS|-BOL/.test(d) ? lista([[dn1, 2]]) : [];
  if (/^(REDUCAO|RED-)/.test(d)) {
    // Ponta-bolsa: só a bolsa (lado maior). Bolsa-bolsa: uma de cada DN.
    if (/PONTA BOLSA|PTA-BOL|RPB/.test(d)) return lista([[dn1, 1]]);
    return lista([[dn1, 1], [dn2 ?? dn1, 1]]);
  }
  if (/^CAP/.test(d) || /^ADAPTADOR/.test(d)) return lista([[dn1, 1]]);
  if (/^(VALVULA|VAL[-_]EURO)/.test(d)) return lista([[dn1, 2]]);
  return [];
}

/** Quantidade de juntas de um DN para a quantidade do item (tubo em metro: barras de 6 m; DN ≥ 700: 7 m). */
export function quantidadeJuntas(j: JuntaDoItem, quantidadeItem: number, unidade: string, descricao: string): number {
  const d = semAcento(descricao);
  const tubo = /^TUBO( PONTA E BOLSA|\s+(TK\d+JGS|TUBINTK\d))/.test(d);
  const pecas = tubo && unidade === "M" ? Math.ceil(quantidadeItem / (j.dn >= 700 ? 7 : 6) - 1e-9) : Math.ceil(quantidadeItem - 1e-9);
  return pecas * j.porPeca;
}
