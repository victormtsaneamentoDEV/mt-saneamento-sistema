import { calcularResultadoLiquido, type ConfigResultado, type OpcoesComposicao } from "@mt-saneamento/regras";

/** Colunas do orçamento e dos itens que a conta do Resultado líquido usa (página do orçamento e meta do mês). */
export const COLUNAS_ORC_RESULTADO = "id, frete, comissao, cliente_contribuinte, entrega_uf, frete_pct, despesas_pct, impostos_removidos";
export const COLUNAS_ITEM_RESULTADO = "orcamento_id, descricao, quantidade, custo_com_ipi, custo_jti, custo_jte, preco_com_ipi, aliquota_ipi, difal";

type Num = number | string | null;

export interface OrcResultado {
  frete: string | null;
  comissao: Num;
  cliente_contribuinte: boolean | null;
  entrega_uf: string | null;
  frete_pct: Num;
  despesas_pct: Num;
  impostos_removidos: string[] | null;
}

export interface ItemResultadoBanco {
  descricao: string;
  quantidade: Num;
  custo_com_ipi: Num;
  custo_jti: Num;
  custo_jte: Num;
  preco_com_ipi: Num;
  aliquota_ipi: Num;
  difal: Num;
}

/** Juntas JTI/JTE entram no custo pelo valor delas (são custo real da MT). */
export const juntasDoItem = (i: Pick<ItemResultadoBanco, "custo_jti" | "custo_jte">) => Number(i.custo_jti ?? 0) + Number(i.custo_jte ?? 0);

/** Opções da conta tiradas do orçamento: frete CIF/FOB, DIFAL, comissão, UF, contribuinte, frete/despesas próprios. */
export function opcoesDoOrcamento(orc: OrcResultado, itens: Pick<ItemResultadoBanco, "difal">[]): OpcoesComposicao {
  return {
    cif: /^\s*CIF/i.test(orc.frete ?? ""),
    difal: Number(itens[0]?.difal ?? 0),
    comissao: Number(orc.comissao ?? 0),
    contribuinte: orc.cliente_contribuinte,
    uf: orc.entrega_uf,
    fretePct: orc.frete_pct === null ? null : Number(orc.frete_pct),
    despesasPct: orc.despesas_pct === null ? null : Number(orc.despesas_pct),
    removidos: orc.impostos_removidos ?? [],
  };
}

/** Resultado líquido do orçamento (mesma conta do quadro "Resultado líquido"). */
export function resultadoDoOrcamento(orc: OrcResultado, itens: ItemResultadoBanco[], cfg: ConfigResultado) {
  return calcularResultadoLiquido(
    itens.map((i) => ({
      descricao: i.descricao,
      quantidade: Number(i.quantidade),
      custoComIpi: Number(i.custo_com_ipi) + juntasDoItem(i),
      precoComIpi: Number(i.preco_com_ipi),
      aliquotaIpi: Number(i.aliquota_ipi),
    })),
    opcoesDoOrcamento(orc, itens),
    cfg,
  );
}
