import { arredondar2, arredondarParaCimaReais } from "./dinheiro";
import { calcularResultadoLiquido, type ConfigResultado, type Resultado } from "./resultado-liquido";

/**
 * "Editar o total" do orçamento (Victor, 25/11/2026): o vendedor digita o total que quer e o sistema muda o preço de
 * TODOS os itens na mesma proporção (mesmo % em cada um), mexendo só no multiplicador de cada item — custo, desconto,
 * impostos e encargos ficam como estão. Como cada preço é arredondado para cima em reais, a sobra de poucos reais vai
 * para um item de quantidade inteira, para o total bater exato.
 */
export interface ItemAjuste {
  id: number;
  quantidade: number;
  custoComIpi: number;
  multiplicador: number;
  desconto: number;
  encargos: number;
  /** Valor somado direto no preço, sem encargos (juntas JTI/JTE). */
  extra?: number;
  /** Preço com centavos, sem subir ao real inteiro (orcamento_itens.sem_arredondar; Victor, 11/12/2026). */
  semArredondar?: boolean;
}

export interface ResultadoAjuste {
  /** Multiplicador novo de cada item (8 casas, como no banco). */
  multiplicadores: Map<number, number>;
  /** Preço unitário novo de cada item. */
  precos: Map<number, number>;
  total: number;
  /** Variação média dos preços (ex.: −0,08 = 8% mais barato). */
  variacao: number;
}

/** Mesmo cálculo do banco: ceil(round(custo × multiplicador × (1 − desconto) ÷ (1 − encargos), 4)). */
export function precoAjuste(i: ItemAjuste, multiplicador: number): number {
  const x = (i.custoComIpi * multiplicador * (1 - i.desconto)) / (1 - i.encargos) + (i.extra ?? 0);
  return i.semArredondar ? arredondar2(x) : arredondarParaCimaReais(x);
}

const oito = (m: number) => Math.round(m * 1e8) / 1e8;
const somar = (itens: ItemAjuste[], preco: (i: ItemAjuste) => number) =>
  Math.round(itens.reduce((a, i) => a + i.quantidade * preco(i), 0) * 1000) / 1000;

export function totalAtual(itens: ItemAjuste[]): number {
  return somar(itens, (i) => precoAjuste(i, i.multiplicador));
}

/** Menor multiplicador (8 casas) que dá exatamente o preço `alvo` (ou null se não existir). Também usado no "Editar valor" do item. */
export function multiplicadorParaPreco(i: ItemAjuste, alvo: number): number | null {
  const base = i.custoComIpi * (1 - i.desconto);
  if (!(base > 0) || alvo < 0.01) return null;
  if (i.semArredondar) {
    // Preço com centavos: procura em volta do multiplicador exato o menor que dá `alvo`.
    const m0 = oito(((alvo - (i.extra ?? 0)) * (1 - i.encargos)) / base);
    for (let k = -200; k <= 200; k++) {
      const m = oito(m0 + k * 1e-8);
      if (m > 0 && precoAjuste(i, m) === alvo) return m;
    }
    return null;
  }
  // Logo acima de (alvo − 1): o arredondamento para cima leva para `alvo`.
  let m = oito(((alvo - (i.extra ?? 0) - 1 + 0.001) * (1 - i.encargos)) / base);
  for (let k = 0; k < 5 && precoAjuste(i, m) < alvo; k++) m = oito(m + 1e-8 * 10 ** k);
  return m > 0 && precoAjuste(i, m) === alvo ? m : null;
}

export function ajustarParaTotal(itens: ItemAjuste[], alvo: number): ResultadoAjuste {
  const atual = totalAtual(itens);
  const ajustaveis = itens.filter((i) => i.custoComIpi > 0 && i.quantidade > 0);
  if (!ajustaveis.length || atual <= 0) throw new Error("Orçamento sem itens com custo para ajustar.");
  // Fator f: preço de cada item = custo × (multiplicador × f) … ; procura o maior f com total ≤ alvo.
  const totalCom = (f: number) => somar(itens, (i) => (ajustaveis.includes(i) ? precoAjuste(i, oito(i.multiplicador * f)) : precoAjuste(i, i.multiplicador)));
  let lo = 0;
  let hi = Math.max(2, (alvo / atual) * 2);
  for (let k = 0; k < 80; k++) {
    const meio = (lo + hi) / 2;
    if (totalCom(meio) <= alvo) lo = meio;
    else hi = meio;
  }
  const multiplicadores = new Map<number, number>();
  const precos = new Map<number, number>();
  for (const i of itens) {
    const m = ajustaveis.includes(i) ? oito(i.multiplicador * lo) : i.multiplicador;
    multiplicadores.set(i.id, m);
    precos.set(i.id, precoAjuste(i, m));
  }
  // Sobra (poucos reais): R$ 1 de cada vez nos itens de quantidade inteira, do mais caro para o mais barato, em rodízio,
  // para nenhum item ficar fora da proporção.
  let sobra = Math.round((alvo - somar(itens, (i) => precos.get(i.id)!)) * 1000) / 1000;
  const candidatos = ajustaveis.filter((i) => Number.isInteger(i.quantidade)).sort((a, b) => precos.get(b.id)! - precos.get(a.id)!);
  for (let mexeu = true; sobra > 0 && mexeu; ) {
    mexeu = false;
    for (const i of candidatos) {
      if (sobra < i.quantidade) continue;
      const novo = precos.get(i.id)! + 1;
      const m = multiplicadorParaPreco(i, novo);
      if (m === null) continue;
      multiplicadores.set(i.id, m);
      precos.set(i.id, novo);
      sobra = Math.round((sobra - i.quantidade) * 1000) / 1000;
      mexeu = true;
      if (sobra <= 0) break;
    }
  }
  // Centavos que sobram: R$ 0,01 de cada vez nos itens sem arredondar (quantidade inteira), mesmo rodízio.
  sobra = Math.round((alvo - somar(itens, (i) => precos.get(i.id)!)) * 1000) / 1000;
  const comCentavos = candidatos.filter((i) => i.semArredondar);
  for (let mexeu = true; sobra > 0.0001 && mexeu; ) {
    mexeu = false;
    for (const i of comCentavos) {
      if (sobra + 0.0001 < i.quantidade * 0.01) continue;
      const novo = arredondar2(precos.get(i.id)! + 0.01);
      const m = multiplicadorParaPreco(i, novo);
      if (m === null) continue;
      multiplicadores.set(i.id, m);
      precos.set(i.id, novo);
      sobra = Math.round((sobra - i.quantidade * 0.01) * 1000) / 1000;
      mexeu = true;
      if (sobra <= 0.0001) break;
    }
  }
  const total = somar(itens, (i) => precos.get(i.id)!);
  return { multiplicadores, precos, total, variacao: total / atual - 1 };
}

/** Prévia do "Editar total" (Victor, 25/11/2026): o lucro líquido que o orçamento teria com o total digitado. */
export type ItemPrevia = ItemAjuste & { descricao: string; aliquotaIpi?: number };
export type OpcoesPrevia = Parameters<typeof calcularResultadoLiquido>[1];

export function previaLucro(itens: ItemPrevia[], alvo: number, opcoes: OpcoesPrevia, cfg: ConfigResultado): Resultado & { total: number } {
  const r = ajustarParaTotal(itens, alvo);
  const res = calcularResultadoLiquido(
    itens.map((i) => ({ descricao: i.descricao, quantidade: i.quantidade, custoComIpi: i.custoComIpi, precoComIpi: r.precos.get(i.id)!, aliquotaIpi: i.aliquotaIpi })),
    opcoes,
    cfg,
  );
  return { ...res, total: r.total };
}

/** Menor total (em reais inteiros) com lucro líquido ≥ `minimo` (fração da nota); null se nem o dobro do total chega. */
export function menorTotalComLucro(itens: ItemPrevia[], minimo: number, opcoes: OpcoesPrevia, cfg: ConfigResultado): number | null {
  const custo = itens.reduce((a, i) => a + i.quantidade * i.custoComIpi, 0);
  let lo = Math.floor(custo);
  let hi = Math.ceil(totalAtual(itens) * 2);
  const ok = (t: number) => previaLucro(itens, t, opcoes, cfg).percentual >= minimo;
  if (!ok(hi)) return null;
  while (hi - lo > 1) {
    const meio = Math.floor((lo + hi) / 2);
    if (ok(meio)) hi = meio;
    else lo = meio;
  }
  return hi;
}
