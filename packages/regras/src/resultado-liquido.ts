/**
 * Resultado líquido do orçamento (Marco e Victor, 13/11/2026). Tudo em fração do valor da nota de venda:
 *
 *   lucro = nota − custo do material − PIS − COFINS − ICMS efetivo − IPI − frete (só CIF) − despesas − DIFAL
 *
 * - ICMS pela UF de entrega (Victor, 25/11/2026, "a parte certa pela lei"): em MT, por item — com IPI 12% com redução
 *   de 75% (3%), sem IPI 17% com redução de 83% (2,89%); fora de MT, interestadual 12% com redução de 75% (3%).
 *   Vale para cliente contribuinte também (a MT recolhe do mesmo jeito).
 * - IPI (custo da MT): 3,25% por item; parafuso 6,5%; válvulas, tampas, anéis e peças galvanizadas sem IPI.
 * - Frete: 10% da nota só quando o frete é CIF; FOB = 0. Pode ser mudado/removido em cada orçamento (25/11/2026).
 * - Despesas da empresa (funcionários, água, luz…): 10%; pode ser mudado/removido em cada orçamento (25/11/2026).
 * - DIFAL: cliente NÃO contribuinte com entrega fora de MT — a MT paga (interna do destino − 12%), somado no preço.
 * - Comissão do vendedor: por orçamento (padrão 2%).
 */
export interface ConfigResultado {
  pis: number;
  cofins: number;
  /** ICMS dos itens COM IPI e a redução do benefício. */
  icms: number;
  reducao_icms: number;
  /** ICMS dos itens SEM IPI (válvulas, tampas, anéis…) e a redução do benefício. */
  icms_sem_ipi: number;
  reducao_icms_sem_ipi: number;
  ipi: number;
  ipi_parafuso: number;
  /** Palavras da descrição que indicam item sem IPI (sem acento ou com, tanto faz). */
  sem_ipi: string[];
  frete_cif: number;
  despesas: number;
  /** Lucro líquido mínimo desejado (para a cor verde). */
  meta_lucro: number;
  icms_interestadual: number;
  /** Redução do benefício na venda para fora de MT. */
  reducao_icms_interestadual: number;
  /** IRPJ + CSLL do lucro presumido sobre a receita sem IPI (Victor, 27/11/2026, pelos DARFs: ≈ 3,08%). */
  irpj_csll: number;
  /** Itens desligados na tela (valor guardado para religar); desligado = 0 na conta. */
  guardados?: Record<string, number>;
}

export const CONFIG_RESULTADO_PADRAO: ConfigResultado = {
  pis: 0.0065,
  cofins: 0.03,
  icms: 0.17,
  reducao_icms: 0.85,
  icms_sem_ipi: 0.17,
  reducao_icms_sem_ipi: 0.85,
  ipi: 0.0325,
  ipi_parafuso: 0.065,
  sem_ipi: ["VALVULA", "VÁLVULA", "REGISTRO", "TAMPA", "TAMPÃO", "TAMPAO", "ANEL", "ARRUELA", "GALVANIZ"],
  frete_cif: 0.1,
  despesas: 0.1,
  meta_lucro: 0.1,
  icms_interestadual: 0.12,
  reducao_icms_interestadual: 0.7,
  irpj_csll: 0.0308,
};

/** Junta a configuração salva com o padrão (campo faltando ou inválido usa o padrão). */
export function lerConfigResultado(valor: unknown): ConfigResultado {
  const v = (valor && typeof valor === "object" ? valor : {}) as Record<string, unknown>;
  const c = { ...CONFIG_RESULTADO_PADRAO };
  for (const k of Object.keys(c) as Array<keyof ConfigResultado>) {
    if (k === "guardados") {
      if (v.guardados && typeof v.guardados === "object") c.guardados = v.guardados as Record<string, number>;
      continue;
    }
    if (k === "sem_ipi") {
      if (Array.isArray(v.sem_ipi)) c.sem_ipi = v.sem_ipi.map(String).filter(Boolean);
    } else if (typeof v[k] === "number" && Number.isFinite(v[k]) && (v[k] as number) >= 0 && (v[k] as number) < 1) {
      (c[k] as number) = v[k] as number;
    }
  }
  return c;
}

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();

/** IPI que a MT paga sobre a venda deste item (fração). */
export function ipiDoItem(descricao: string, cfg: ConfigResultado): number {
  const d = semAcento(descricao);
  if (/\bPARAFUSO|\bPARFUSO/.test(d)) return cfg.ipi_parafuso;
  if (cfg.sem_ipi.some((p) => p && d.includes(semAcento(p)))) return 0;
  return cfg.ipi;
}

/** ICMS efetivo do item (fração da nota) pela UF de entrega: MT (ou sem UF) por item; fora de MT interestadual. */
export function icmsDoItem(descricao: string, cfg: ConfigResultado, uf?: string | null): number {
  const u = (uf ?? "").trim().toUpperCase();
  if (u && u !== "MT") return cfg.icms_interestadual * (1 - cfg.reducao_icms_interestadual);
  return ipiDoItem(descricao, cfg) > 0 ? cfg.icms * (1 - cfg.reducao_icms) : cfg.icms_sem_ipi * (1 - cfg.reducao_icms_sem_ipi);
}

/** Frete e despesas deste orçamento: o valor do orçamento quando foi mudado; senão, o padrão da configuração. */
export function freteDespesas(
  cfg: ConfigResultado,
  orc: { fretePct?: number | null; despesasPct?: number | null },
): { frete: number; despesas: number } {
  return {
    frete: orc.fretePct === null || orc.fretePct === undefined ? cfg.frete_cif : orc.fretePct,
    despesas: orc.despesasPct === null || orc.despesasPct === undefined ? cfg.despesas : orc.despesasPct,
  };
}

/** DIFAL (fração) para cliente não contribuinte; 0 se contribuinte, não informado, venda em MT ou UF sem alíquota. */
export function difalPara(
  contribuinte: boolean | null | undefined,
  uf: string | null | undefined,
  icmsInternoUf: Record<string, number>,
  icmsInterestadual: number,
): number {
  if (contribuinte !== false || !uf || uf.toUpperCase() === "MT") return 0;
  const interna = icmsInternoUf[uf.toUpperCase()];
  if (typeof interna !== "number") return 0;
  return Math.max(0, Math.round((interna - icmsInterestadual) * 1e4) / 1e4);
}

export interface ItemResultado {
  descricao: string;
  quantidade: number;
  custoComIpi: number;
  precoComIpi: number;
  /** IPI pago na compra (fração) — volta como crédito, porque a MT é indústria. */
  aliquotaIpi?: number;
}

/**
 * Conta de UM item pela lei (indústria no lucro presumido, 25/11/2026), em R$ por unidade:
 * nota = P × (1 + IPI); IPI por fora (repassado); custo sem o IPI da compra (crédito);
 * ICMS = t × P × (1 + IPI) se consumidor final, t × P se contribuinte; PIS/COFINS sobre (P − ICMS).
 */
function contaItem(
  item: { descricao: string; custoComIpi: number; precoComIpi: number; aliquotaIpi?: number },
  cfg: ConfigResultado,
  o: { contribuinte?: boolean | null; uf?: string | null; removidos?: string[] | null },
) {
  const fora = (x: string) => (o.removidos ?? []).includes(x);
  const ipiV = ipiDoItem(item.descricao, cfg);
  const nota = item.precoComIpi;
  const p = nota / (1 + ipiV);
  const ipi = nota - p;
  const icms = fora("ICMS") ? 0 : icmsDoItem(item.descricao, cfg, o.uf) * p * (o.contribuinte === true ? 1 : 1 + ipiV);
  const pis = fora("PIS") ? 0 : cfg.pis * (p - icms);
  const cofins = fora("COFINS") ? 0 : cfg.cofins * (p - icms);
  const custo = item.custoComIpi / (1 + (item.aliquotaIpi ?? ipiV));
  const irpj = fora("IRPJ_CSLL") ? 0 : (cfg.irpj_csll ?? 0) * p;
  return { nota, ipi, icms, pis, cofins, irpj, custo };
}

export interface LinhaResultado {
  rotulo: string;
  valor: number;
  detalhe?: string;
}

export interface Resultado {
  nota: number;
  custo: number;
  descontos: LinhaResultado[];
  lucro: number;
  /** Lucro sobre a nota (fração). */
  percentual: number;
  situacao: "prejuizo" | "abaixo" | "ok";
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const pct = (f: number) => `${(f * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;

/**
 * Desconto sai de frete, despesas e lucro (Victor, 25/11/2026: "tirar da margem de frete, despesas e lucro, que a
 * gente tem liberdade de mexer"). `sobra` = nota − custo − impostos − comissão − DIFAL (o que é lei/fixo).
 * Sobra ≥ cheio (frete + despesas + lucro da meta): frete e despesas cheios, o resto é lucro.
 * Sobra menor: os três encolhem na mesma proporção. Sobra negativa: frete e despesas zeram e o lucro fica negativo.
 */
export function repartirSobra(sobra: number, cheio: { frete: number; despesas: number; lucro: number }) {
  const total = cheio.frete + cheio.despesas + cheio.lucro;
  // Tolerância de centavos: o preço cheio (arredondado para cima) sempre cobre os três; arredondar não pode "reduzir".
  if (sobra >= total - 0.05) return { frete: cheio.frete, despesas: cheio.despesas, lucro: sobra - cheio.frete - cheio.despesas, fator: 1 };
  if (sobra <= 0 || total <= 0) return { frete: 0, despesas: 0, lucro: sobra, fator: 0 };
  const f = sobra / total;
  return { frete: cheio.frete * f, despesas: cheio.despesas * f, lucro: cheio.lucro * f, fator: f };
}

export function calcularResultadoLiquido(
  itens: ItemResultado[],
  opcoes: { cif: boolean; difal: number; comissao?: number; contribuinte?: boolean | null; uf?: string | null; fretePct?: number | null; despesasPct?: number | null; removidos?: string[] | null },
  cfg: ConfigResultado,
): Resultado {
  const fd = freteDespesas(cfg, opcoes);
  const foraDeMt = !!opcoes.uf && opcoes.uf.trim().toUpperCase() !== "MT";
  const soma = { nota: 0, ipi: 0, icms: 0, pis: 0, cofins: 0, irpj: 0, custo: 0 };
  for (const it of itens) {
    const c = contaItem(it, cfg, opcoes);
    for (const k of Object.keys(soma) as Array<keyof typeof soma>) soma[k] += c[k] * it.quantidade;
  }
  const nota = r2(soma.nota);
  const custo = r2(soma.custo);
  const ipi = r2(soma.ipi);
  const icms = r2(soma.icms);
  const descontos: LinhaResultado[] = [
    { rotulo: "PIS", valor: r2(soma.pis), detalhe: `${pct(cfg.pis)} sobre a mercadoria sem IPI e sem ICMS` },
    { rotulo: "COFINS", valor: r2(soma.cofins), detalhe: `${pct(cfg.cofins)} sobre a mercadoria sem IPI e sem ICMS` },
    {
      rotulo: "ICMS",
      valor: icms,
      detalhe: foraDeMt
        ? `fora de MT: ${pct(cfg.icms_interestadual)} − ${pct(cfg.reducao_icms_interestadual)} = ${pct(cfg.icms_interestadual * (1 - cfg.reducao_icms_interestadual))}`
        : `MT: com IPI ${pct(cfg.icms)} − ${pct(cfg.reducao_icms)} = ${pct(cfg.icms * (1 - cfg.reducao_icms))}; sem IPI ${pct(cfg.icms_sem_ipi)} − ${pct(cfg.reducao_icms_sem_ipi)} = ${pct(cfg.icms_sem_ipi * (1 - cfg.reducao_icms_sem_ipi))}`,
    },
    { rotulo: "IRPJ + CSLL", valor: r2(soma.irpj), detalhe: `${pct(cfg.irpj_csll ?? 0)} sobre a mercadoria sem IPI (lucro presumido)` },
    { rotulo: "IPI destacado na nota", valor: ipi, detalhe: `${pct(cfg.ipi)} por fora (parafuso ${pct(cfg.ipi_parafuso)}; válvulas, tampas, anéis e galvanizados sem IPI) — o IPI da compra volta como crédito no custo` },
  ];
  const comissao = opcoes.comissao ? r2(nota * opcoes.comissao) : 0;
  const difal = opcoes.difal > 0 ? r2(nota * opcoes.difal) : 0;
  const impostos = descontos.reduce((a, d) => a + d.valor, 0);
  const rep = repartirSobra(nota - custo - impostos - comissao - difal, {
    frete: opcoes.cif ? nota * fd.frete : 0,
    despesas: nota * fd.despesas,
    lucro: nota * cfg.meta_lucro,
  });
  const reduzido = rep.fator < 1 ? ` → ${pct(nota > 0 ? rep.frete / nota : 0)} (desconto)` : "";
  const reduzidoD = rep.fator < 1 ? ` → ${pct(nota > 0 ? rep.despesas / nota : 0)} (desconto)` : "";
  descontos.push(
    {
      rotulo: "Frete",
      valor: r2(rep.frete),
      detalhe: !opcoes.cif ? "FOB: por conta do cliente" : fd.frete === 0 ? "removido neste orçamento" : `${pct(fd.frete)} (CIF)${fd.frete !== cfg.frete_cif ? " · deste orçamento" : ""}${reduzido}`,
    },
    {
      rotulo: "Despesas da empresa",
      valor: r2(rep.despesas),
      detalhe: fd.despesas === 0 ? "removidas neste orçamento" : `${pct(fd.despesas)}${fd.despesas !== cfg.despesas ? " · deste orçamento" : ""}${reduzidoD}`,
    },
  );
  if (opcoes.comissao) descontos.push({ rotulo: "Comissão do vendedor", valor: comissao, detalhe: pct(opcoes.comissao) });
  if (opcoes.difal > 0) descontos.push({ rotulo: "DIFAL", valor: difal, detalhe: `${pct(opcoes.difal)} (não contribuinte fora de MT: a MT paga; somado nos preços)` });
  const lucro = r2(nota - custo - descontos.reduce((a, d) => a + d.valor, 0));
  const percentual = nota > 0 ? lucro / nota : 0;
  return { nota, custo, descontos, lucro, percentual, situacao: lucro < 0 ? "prejuizo" : percentual < cfg.meta_lucro - 1e-9 ? "abaixo" : "ok" };
}

export interface OpcoesComposicao {
  cif: boolean;
  difal: number;
  comissao: number;
  contribuinte?: boolean | null;
  uf?: string | null;
  fretePct?: number | null;
  despesasPct?: number | null;
  /** Impostos tirados deste orçamento (PIS, COFINS, ICMS, IRPJ_CSLL). */
  removidos?: string[] | null;
}

/** Como o preço de UM item se divide: custo + impostos + frete + despesas + comissão + DIFAL + lucro (por unidade). */
export function composicaoItem(
  item: { descricao: string; custoComIpi: number; precoComIpi: number; aliquotaIpi?: number },
  opcoes: OpcoesComposicao,
  cfg: ConfigResultado,
) {
  const p = item.precoComIpi;
  const fd = freteDespesas(cfg, opcoes);
  const c = contaItem(item, cfg, opcoes);
  const impostos = r2(c.ipi + c.icms + c.pis + c.cofins + c.irpj);
  const comissao = r2(p * opcoes.comissao);
  const difal = r2(p * opcoes.difal);
  const custo = r2(c.custo);
  // Desconto sai de frete, despesas e lucro (repartirSobra).
  const rep = repartirSobra(p - custo - impostos - comissao - difal, { frete: opcoes.cif ? p * fd.frete : 0, despesas: p * fd.despesas, lucro: p * cfg.meta_lucro });
  const frete = r2(rep.frete);
  const despesas = r2(rep.despesas);
  const lucro = r2(p - custo - impostos - frete - despesas - comissao - difal);
  return { custo, impostos, frete, despesas, comissao, difal, lucro, percentual: p > 0 ? lucro / p : 0, fator: rep.fator };
}
