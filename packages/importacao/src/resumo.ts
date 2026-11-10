import { saldoPorMarca, saldoTotal, statusEstoque, type StatusEstoque } from "@mt-saneamento/regras";
import type { DadosImportacao } from "./tipos";

export interface ResumoProduto {
  codigo: string;
  descricao: string;
  categoria: string;
  saldoInicial: number;
  saldo: number;
  porMarca: Record<string, number>;
  status: StatusEstoque;
  marcaNegativa: boolean;
  valorUnitario: number | null;
  valorTotal: number;
}

export interface ResumoImportacao {
  produtos: number;
  produtosAtivos: number;
  categorias: number;
  semValor: number;
  emRevisao: number;
  semMinimoDefinido: number;
  movimentosIniciais: number;
  movimentosEntrada: number;
  movimentosSaida: number;
  unidadesIniciais: number;
  /** Unidades vindas das colunas Contagem_* (produtos sem Estoque_Inicial_Marca). */
  unidadesContagem: number;
  unidadesEntrada: number;
  unidadesSaida: number;
  valorInicial: number;
  /** Só a aba Estoque_Inicial_Marca (é o que o painel atual mostra). */
  inicial: { unidades: number; valor: number; comEstoque: number; zerados: number };
  /** Inicial + entradas − saídas (o saldo real). */
  atual: { unidades: number; valor: number; comEstoque: number; zerados: number; repor: number; negativos: number };
  porProduto: ResumoProduto[];
}

const r2 = (v: number) => Math.round(v * 100) / 100;

export function resumir(d: DadosImportacao): ResumoImportacao {
  const porCodigo = new Map(d.produtos.map((p) => [p.codigo, p]));
  const movsPorProduto = new Map<string, typeof d.movimentos>();
  for (const m of d.movimentos) {
    const lista = movsPorProduto.get(m.codigoProduto) ?? [];
    lista.push(m);
    movsPorProduto.set(m.codigoProduto, lista);
  }

  const porProduto: ResumoProduto[] = d.produtos.map((p) => {
    const movs = movsPorProduto.get(p.codigo) ?? [];
    const pm = saldoPorMarca(movs.map((m) => ({ marca: m.marca, tipo: m.tipo, quantidade: m.quantidade })));
    const saldo = saldoTotal(pm);
    // "Inicial da planilha" = só a aba Estoque_Inicial_Marca (é o que o painel do AppSheet soma).
    const saldoInicial = saldoTotal(
      saldoPorMarca(
        movs.filter((m) => m.origemId.startsWith("EIM:")).map((m) => ({ marca: m.marca, tipo: m.tipo, quantidade: m.quantidade })),
      ),
    );
    return {
      codigo: p.codigo,
      descricao: p.descricao,
      categoria: p.categoria,
      saldoInicial,
      saldo,
      porMarca: Object.fromEntries([...pm].filter(([, q]) => q !== 0)),
      status: statusEstoque(saldo, p.estoqueMinimo),
      marcaNegativa: [...pm.values()].some((q) => q < 0),
      valorUnitario: p.valorUnitario,
      valorTotal: r2(saldo * (p.valorUnitario ?? 0)),
    };
  });

  const ativos = porProduto.filter((r) => porCodigo.get(r.codigo)!.ativo);
  const soma = (xs: number[]) => xs.reduce((s, x) => s + Math.round(x * 1000), 0) / 1000;
  const somaR$ = (xs: number[]) => xs.reduce((s, x) => s + Math.round(x * 100), 0) / 100;
  const movs = (t: string) => d.movimentos.filter((m) => m.tipo === t);

  return {
    produtos: d.produtos.length,
    produtosAtivos: ativos.length,
    categorias: d.categorias.length,
    semValor: d.produtos.filter((p) => p.valorUnitario === null).length,
    emRevisao: d.produtos.filter((p) => p.emRevisao).length,
    semMinimoDefinido: d.produtos.filter((p) => !p.minimoDefinido).length,
    movimentosIniciais: movs("INICIAL").length,
    movimentosEntrada: movs("ENTRADA").length,
    movimentosSaida: movs("SAIDA").length,
    unidadesIniciais: soma(movs("INICIAL").map((m) => m.quantidade)),
    unidadesContagem: soma(d.movimentos.filter((m) => m.origemId.startsWith("CONT:")).map((m) => m.quantidade)),
    unidadesEntrada: soma(movs("ENTRADA").map((m) => m.quantidade)),
    unidadesSaida: soma(movs("SAIDA").map((m) => m.quantidade)),
    valorInicial: somaR$(ativos.map((r) => r2(r.saldoInicial * (r.valorUnitario ?? 0)))),
    inicial: {
      unidades: soma(ativos.map((r) => r.saldoInicial)),
      valor: somaR$(ativos.map((r) => r2(r.saldoInicial * (r.valorUnitario ?? 0)))),
      comEstoque: ativos.filter((r) => r.saldoInicial > 0).length,
      zerados: ativos.filter((r) => r.saldoInicial <= 0).length,
    },
    atual: {
      unidades: soma(ativos.map((r) => r.saldo)),
      valor: somaR$(ativos.map((r) => r.valorTotal)),
      comEstoque: ativos.filter((r) => r.saldo > 0).length,
      zerados: ativos.filter((r) => r.status === "ZERADO").length,
      repor: ativos.filter((r) => r.status === "REPOR").length,
      negativos: ativos.filter((r) => r.status === "NEGATIVO" || r.marcaNegativa).length,
    },
    porProduto,
  };
}
