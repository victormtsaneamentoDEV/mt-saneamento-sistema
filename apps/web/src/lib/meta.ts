import { lerConfigResultado } from "@mt-saneamento/regras";
import { somarDias } from "./datas";
import { COLUNAS_ITEM_RESULTADO, COLUNAS_ORC_RESULTADO, resultadoDoOrcamento, type ItemResultadoBanco, type OrcResultado } from "./resultado-orcamento";
import type { clienteServidor } from "./supabase/servidor";

/**
 * Meta do mês (Victor, 09/12/2026: "meta de faturamento mensal de 2 milhões… lucro líquido de 20% já abatendo todos
 * os impostos, frete, despesas e comissão"; para valer em 2027). Faturamento conta na APROVAÇÃO (pedido criado no mês,
 * menos cancelados); lucro = quadro "Resultado líquido" de cada orçamento aprovado. "Gordura" = lucro acima da meta
 * de % acumulado no mês: o quanto ainda dá para ceder num cliente difícil sem o mês cair abaixo da meta.
 * Só Admin/Gerente veem. Configuração em `configuracoes.meta_mensal` (Mais → Impostos e custos).
 */
export interface ConfigMeta {
  ativa: boolean;
  /** Faturamento do mês (R$, com IPI). */
  faturamento: number;
  /** Lucro líquido sobre a nota (fração). */
  lucro: number;
  /** Mês em que a meta passa a valer ("2027-01"); antes disso o Início mostra como prévia. */
  inicio: string;
}

export const META_PADRAO: ConfigMeta = { ativa: true, faturamento: 2_000_000, lucro: 0.2, inicio: "2027-01" };

export function lerMeta(valor: unknown): ConfigMeta {
  const v = (valor && typeof valor === "object" ? valor : {}) as Record<string, unknown>;
  const num = (x: unknown, min: number, max: number, padrao: number) => (typeof x === "number" && Number.isFinite(x) && x >= min && x < max ? x : padrao);
  return {
    ativa: typeof v.ativa === "boolean" ? v.ativa : META_PADRAO.ativa,
    faturamento: num(v.faturamento, 0, 1e12, META_PADRAO.faturamento),
    lucro: num(v.lucro, 0, 1, META_PADRAO.lucro),
    inicio: typeof v.inicio === "string" && /^\d{4}-\d{2}$/.test(v.inicio) ? v.inicio : META_PADRAO.inicio,
  };
}

export interface MetaDoMes {
  meta: ConfigMeta;
  /** A meta já vale neste mês (senão é prévia). */
  valendo: boolean;
  pedidos: number;
  faturado: number;
  lucro: number;
  /** Lucro / faturado (fração). */
  percentual: number;
  /** Lucro acima (+) ou abaixo (−) da meta de % sobre o que já foi faturado. */
  gordura: number;
  faltaFaturar: number;
  /** Dias úteis (seg–sex) que restam no mês, contando hoje; 0 em mês passado. */
  diasUteis: number;
  /** Aprovados cujo orçamento não deu para ler (entram no faturado pelo total do pedido, sem lucro). */
  semConta: number;
}

function diasUteisRestantes(hoje: string, fimMes: string): number {
  let n = 0;
  for (let d = hoje; d <= fimMes; d = somarDias(d, 1)) {
    const dia = new Date(`${d}T12:00:00Z`).getUTCDay();
    if (dia !== 0 && dia !== 6) n++;
  }
  return n;
}

type Cliente = Awaited<ReturnType<typeof clienteServidor>>;

/** Números da meta no mês [inicioMes, proximoMes). null se não deu para ler (sem permissão ou falha). */
export async function carregarMeta(sb: Cliente, inicioMes: string, proximoMes: string, hoje: string): Promise<MetaDoMes | null> {
  const { data: cfgs, error: e0 } = await sb.from("configuracoes").select("chave, valor").in("chave", ["meta_mensal", "resultado_liquido"]);
  if (e0) return null;
  const meta = lerMeta(cfgs?.find((c) => c.chave === "meta_mensal")?.valor);
  if (!meta.ativa) return null;
  const cfg = lerConfigResultado(cfgs?.find((c) => c.chave === "resultado_liquido")?.valor);

  const { data: peds, error: e1 } = await sb
    .from("pedidos")
    .select("orcamento_id, total")
    .neq("etapa", "CANCELADO")
    .gte("criado_em", `${inicioMes}T00:00:00-04:00`)
    .lt("criado_em", `${proximoMes}T00:00:00-04:00`)
    .limit(5000);
  if (e1 || !peds) return null;
  const ids = [...new Set(peds.map((p) => p.orcamento_id).filter((x): x is number => x !== null))];

  const orcs = new Map<number, OrcResultado>();
  const itens = new Map<number, ItemResultadoBanco[]>();
  for (let i = 0; i < ids.length; i += 200) {
    const lote = ids.slice(i, i + 200);
    const [{ data: o, error: e2 }, { data: it, error: e3 }] = await Promise.all([
      sb.from("orcamentos").select(COLUNAS_ORC_RESULTADO).in("id", lote),
      sb.from("orcamento_itens").select(COLUNAS_ITEM_RESULTADO).in("orcamento_id", lote).limit(20000),
    ]);
    if (e2 || e3) return null;
    for (const x of (o ?? []) as unknown as Array<OrcResultado & { id: number }>) orcs.set(x.id, x);
    for (const x of (it ?? []) as unknown as Array<ItemResultadoBanco & { orcamento_id: number }>) {
      const l = itens.get(x.orcamento_id) ?? [];
      l.push(x);
      itens.set(x.orcamento_id, l);
    }
  }

  let faturado = 0;
  let lucro = 0;
  let semConta = 0;
  for (const p of peds) {
    const orc = p.orcamento_id !== null ? orcs.get(p.orcamento_id) : undefined;
    const its = p.orcamento_id !== null ? itens.get(p.orcamento_id) : undefined;
    if (!orc || !its?.length) {
      faturado += Number(p.total ?? 0);
      semConta++;
      continue;
    }
    const r = resultadoDoOrcamento(orc, its, cfg);
    faturado += r.nota;
    lucro += r.lucro;
  }
  const fimMes = somarDias(proximoMes, -1);
  const atual = hoje >= inicioMes && hoje <= fimMes;
  return {
    meta,
    valendo: inicioMes.slice(0, 7) >= meta.inicio,
    pedidos: peds.length,
    faturado,
    lucro,
    percentual: faturado > 0 ? lucro / faturado : 0,
    gordura: lucro - meta.lucro * faturado,
    faltaFaturar: Math.max(0, meta.faturamento - faturado),
    diasUteis: atual ? diasUteisRestantes(hoje, fimMes) : 0,
    semConta,
  };
}
