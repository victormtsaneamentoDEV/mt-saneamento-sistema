/**
 * Custo de um item de tabela de preço (PAM, Angolini, Fanuel) para o orçamento.
 *
 * - PAM: custo COM IPI e a alíquota de IPI da tabela (como sempre foi).
 * - Angolini: custo SEM IPI e IPI 0. A tabela geral da Angolini é sempre sem IPI (pedido do Victor em 12/11/2026;
 *   nas propostas da MT as peças da Angolini já saíam com IPI "–").
 *
 * - Fanuel: preços da tabela 2026 são sem impostos → custo sem IPI e IPI 0 (mesma regra da Angolini).
 *
 * Esgoto usa o preço de esgoto quando a tabela tiver um; senão, o de água.
 */
export interface LinhaPrecoTabela {
  marca: string | null;
  ipi: number | string | null;
  preco_sem_ipi: number | string | null;
  preco_com_ipi: number | string | null;
  preco_sem_ipi_esgoto: number | string | null;
  preco_com_ipi_esgoto: number | string | null;
}

export const MARCAS_SEM_IPI = new Set(["ANGOLINI", "FANUEL"]);

export function custoItemTabela(
  p: LinhaPrecoTabela,
  aplicacao: "ÁGUA" | "ESGOTO" | string,
): { custo: number; ipi: number } {
  const esgoto = aplicacao === "ESGOTO" && p.preco_com_ipi_esgoto !== null;
  if (p.marca && MARCAS_SEM_IPI.has(p.marca.toUpperCase())) {
    const semIpi = esgoto ? p.preco_sem_ipi_esgoto : p.preco_sem_ipi;
    const comIpi = esgoto ? p.preco_com_ipi_esgoto : p.preco_com_ipi;
    // Sem a coluna "sem IPI" na tabela: tira o IPI do preço com IPI.
    const custo =
      semIpi !== null
        ? Number(semIpi)
        : Math.round((Number(comIpi) / (1 + Number(p.ipi ?? 0))) * 1e4) / 1e4;
    return { custo, ipi: 0 };
  }
  return {
    custo: Number(esgoto ? p.preco_com_ipi_esgoto : p.preco_com_ipi),
    ipi: Number(p.ipi ?? 0),
  };
}
