/**
 * Resultado líquido do orçamento (Marco e Victor, 13/11/2026). Tudo em fração do valor da nota de venda:
 *
 *   lucro = nota − custo do material − PIS − COFINS − ICMS efetivo − IPI − frete (só CIF) − despesas − DIFAL
 *
 * - ICMS: 12% com redução de 75% no benefício → 3% da nota; cliente contribuinte de ICMS: sem ICMS (16/11/2026).
 * - IPI (custo da MT): 3,25% por item; parafuso 6,5%; válvulas, tampas, anéis e peças galvanizadas sem IPI.
 * - Frete: 10% da nota só quando o frete é CIF; FOB = 0.
 * - Despesas da empresa (funcionários, água, luz…): 10% fixo.
 * - DIFAL: quando o cliente não é contribuinte, a MT paga (interna do destino − 12%) e já embutiu no preço.
 * - Comissão do vendedor: por orçamento (padrão 2%).
 */
export interface ConfigResultado {
  pis: number;
  cofins: number;
  icms: number;
  reducao_icms: number;
  ipi: number;
  ipi_parafuso: number;
  /** Palavras da descrição que indicam item sem IPI (sem acento ou com, tanto faz). */
  sem_ipi: string[];
  frete_cif: number;
  despesas: number;
  /** Lucro líquido mínimo desejado (para a cor verde). */
  meta_lucro: number;
  icms_interestadual: number;
}

export const CONFIG_RESULTADO_PADRAO: ConfigResultado = {
  pis: 0.0065,
  cofins: 0.03,
  icms: 0.12,
  reducao_icms: 0.75,
  ipi: 0.0325,
  ipi_parafuso: 0.065,
  sem_ipi: ["VALVULA", "VÁLVULA", "REGISTRO", "TAMPA", "TAMPÃO", "TAMPAO", "ANEL", "ARRUELA", "GALVANIZ"],
  frete_cif: 0.1,
  despesas: 0.1,
  meta_lucro: 0.1,
  icms_interestadual: 0.12,
};

/** Junta a configuração salva com o padrão (campo faltando ou inválido usa o padrão). */
export function lerConfigResultado(valor: unknown): ConfigResultado {
  const v = (valor && typeof valor === "object" ? valor : {}) as Record<string, unknown>;
  const c = { ...CONFIG_RESULTADO_PADRAO };
  for (const k of Object.keys(c) as Array<keyof ConfigResultado>) {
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

export function calcularResultadoLiquido(
  itens: ItemResultado[],
  opcoes: { cif: boolean; difal: number; comissao?: number; contribuinte?: boolean | null },
  cfg: ConfigResultado,
): Resultado {
  const nota = r2(itens.reduce((a, i) => a + i.precoComIpi * i.quantidade, 0));
  const custo = r2(itens.reduce((a, i) => a + i.custoComIpi * i.quantidade, 0));
  const ipi = r2(itens.reduce((a, i) => a + i.precoComIpi * i.quantidade * ipiDoItem(i.descricao, cfg), 0));
  const icmsEfetivo = opcoes.contribuinte === true ? 0 : cfg.icms * (1 - cfg.reducao_icms);
  const descontos: LinhaResultado[] = [
    { rotulo: "PIS", valor: r2(nota * cfg.pis), detalhe: pct(cfg.pis) },
    { rotulo: "COFINS", valor: r2(nota * cfg.cofins), detalhe: pct(cfg.cofins) },
    {
      rotulo: "ICMS",
      valor: r2(nota * icmsEfetivo),
      detalhe: opcoes.contribuinte === true ? "cliente contribuinte: sem ICMS" : `${pct(cfg.icms)} com redução de ${pct(cfg.reducao_icms)} = ${pct(icmsEfetivo)}`,
    },
    { rotulo: "IPI", valor: ipi, detalhe: `${pct(cfg.ipi)} (parafuso ${pct(cfg.ipi_parafuso)}; válvulas, tampas, anéis e galvanizados sem IPI)` },
    { rotulo: "Frete", valor: opcoes.cif ? r2(nota * cfg.frete_cif) : 0, detalhe: opcoes.cif ? `${pct(cfg.frete_cif)} (CIF)` : "FOB: por conta do cliente" },
    { rotulo: "Despesas da empresa", valor: r2(nota * cfg.despesas), detalhe: pct(cfg.despesas) },
  ];
  if (opcoes.comissao) descontos.push({ rotulo: "Comissão do vendedor", valor: r2(nota * opcoes.comissao), detalhe: pct(opcoes.comissao) });
  if (opcoes.difal > 0) descontos.push({ rotulo: "DIFAL", valor: r2(nota * opcoes.difal), detalhe: `${pct(opcoes.difal)} (já embutido nos preços)` });
  const lucro = r2(nota - custo - descontos.reduce((a, d) => a + d.valor, 0));
  const percentual = nota > 0 ? lucro / nota : 0;
  return { nota, custo, descontos, lucro, percentual, situacao: lucro < 0 ? "prejuizo" : percentual < cfg.meta_lucro ? "abaixo" : "ok" };
}

export interface OpcoesComposicao {
  cif: boolean;
  difal: number;
  comissao: number;
  contribuinte?: boolean | null;
}

/** Como o preço de UM item se divide: custo + impostos + frete + despesas + comissão + DIFAL + lucro (por unidade). */
export function composicaoItem(
  item: { descricao: string; custoComIpi: number; precoComIpi: number },
  opcoes: OpcoesComposicao,
  cfg: ConfigResultado,
) {
  const p = item.precoComIpi;
  const icms = opcoes.contribuinte === true ? 0 : cfg.icms * (1 - cfg.reducao_icms);
  const impostos = r2(p * (cfg.pis + cfg.cofins + icms + ipiDoItem(item.descricao, cfg)));
  const frete = opcoes.cif ? r2(p * cfg.frete_cif) : 0;
  const despesas = r2(p * cfg.despesas);
  const comissao = r2(p * opcoes.comissao);
  const difal = r2(p * opcoes.difal);
  const lucro = r2(p - item.custoComIpi - impostos - frete - despesas - comissao - difal);
  return { custo: item.custoComIpi, impostos, frete, despesas, comissao, difal, lucro, percentual: p > 0 ? lucro / p : 0 };
}
