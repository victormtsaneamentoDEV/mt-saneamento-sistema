import type {
  Aviso,
  DadosImportacao,
  Linha,
  MovimentoImport,
  PlanilhaEstoque,
  ProdutoImport,
  Rejeicao,
  TipoMov,
  Unidade,
} from "./tipos";

const MARCAS_CONHECIDAS = ["PAM", "ANGOLINI", "FANUEL", "INAPI", "SEM MARCA"];
const COLUNAS_CONTAGEM: Array<[string, string]> = [
  ["Contagem_PAM", "PAM"],
  ["Contagem_Angolini", "ANGOLINI"],
  ["Contagem_Fanuel", "FANUEL"],
  ["Contagem_Sem_marca", "SEM MARCA"],
  ["Contagem_Inapi", "INAPI"],
];

/** Texto limpo ou null. Números inteiros viram "1" (não "1.0"). */
export function texto(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(v);
  const s = String(v).replace(/\s+/g, " ").trim();
  return s === "" ? null : s;
}

/** Descrição: mantém o texto original, só tira espaços das pontas. */
function descricao(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}

export function numero(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const s = String(v).trim().replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function normalizarUnidade(v: unknown): Unidade | null {
  const u = texto(v)?.toUpperCase();
  if (!u) return null;
  if (["UN", "UND", "UNID", "PC", "PÇ", "PEÇ", "PEÇA", "PECA"].includes(u)) return "UN";
  if (["M", "METRO", "METROS"].includes(u)) return "M";
  if (["MM", "MILIMETRO", "MILÍMETRO", "MILIMETROS", "MILÍMETROS"].includes(u)) return "MM";
  return null;
}

export function normalizarMarca(v: unknown): string {
  const m = texto(v)?.toUpperCase();
  return m ?? "SEM MARCA";
}

export function extrairDn(medida: string | null, descr: string): number | null {
  const fonte = medida ?? descr;
  const m = /DN\s*(\d{2,4})/i.exec(fonte);
  return m ? Number(m[1]) : null;
}

function simNao(v: unknown): boolean {
  const s = texto(v)?.toUpperCase();
  return s === "SIM" || s === "S" || s === "TRUE" || s === "Y";
}

/**
 * Datas do AppSheet chegam sem fuso (horário local de Cuiabá, UTC−4, sem horário de verão).
 * O leitor de xlsx devolve como se fosse UTC; aqui escrevemos o mesmo relógio com −04:00.
 */
export function dataCuiaba(v: unknown): string | null {
  if (!(v instanceof Date) || Number.isNaN(v.getTime())) return null;
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    `${v.getUTCFullYear()}-${p(v.getUTCMonth() + 1)}-${p(v.getUTCDate())}` +
    `T${p(v.getUTCHours())}:${p(v.getUTCMinutes())}:${p(v.getUTCSeconds())}-04:00`
  );
}

function tipoMovimento(v: unknown): TipoMov | null {
  const t = texto(v)
    ?.toUpperCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
  if (t === "ENTRADA") return "ENTRADA";
  if (t === "SAIDA") return "SAIDA";
  return null;
}

/**
 * Converte a planilha do AppSheet nos dados do sistema novo.
 * Função pura (sem banco, sem arquivo): fácil de testar e de rodar quantas vezes quiser.
 */
export function transformarEstoque(pl: PlanilhaEstoque): DadosImportacao {
  const rejeicoes: Rejeicao[] = [];
  const avisos: Aviso[] = [];
  const produtos: ProdutoImport[] = [];
  const movimentos: MovimentoImport[] = [];
  const codigos = new Set<string>();

  // Marcas -------------------------------------------------------------------------
  const marcas = new Set(MARCAS_CONHECIDAS);
  for (const l of pl.Marcas) {
    const m = texto(l["Marca"]);
    if (m) marcas.add(m.toUpperCase());
  }
  const marcaValida = (m: string) => marcas.has(m);

  // Produtos -----------------------------------------------------------------------
  pl.Produtos.forEach((l, i) => {
    const linha = i + 2;
    const codigo = texto(l["ID_Produto"]);
    const desc = descricao(l["Descricao"]);
    const categoria = texto(l["Categoria"]);
    const unidade = normalizarUnidade(l["Unidade"]);
    const id = codigo ?? `(linha ${linha})`;

    if (!codigo) return rejeicoes.push({ aba: "Produtos", linha, id, motivo: "sem ID_Produto" });
    if (codigos.has(codigo)) return rejeicoes.push({ aba: "Produtos", linha, id, motivo: "ID_Produto repetido" });
    if (!desc) return rejeicoes.push({ aba: "Produtos", linha, id, motivo: "sem descrição" });
    if (!categoria) return rejeicoes.push({ aba: "Produtos", linha, id, motivo: "sem categoria" });
    if (!unidade) {
      return rejeicoes.push({ aba: "Produtos", linha, id, motivo: `unidade desconhecida: "${texto(l["Unidade"])}"` });
    }

    const minimo = numero(l["Estoque_Minimo"]);
    const valor = numero(l["Valor_Unitario"]);
    const obs = texto(l["Observacoes_Revisao"]);
    const medida = texto(l["Medida"]);
    codigos.add(codigo);
    produtos.push({
      codigo,
      codigoOriginal: texto(l["Codigo_Original"]),
      categoria,
      descricao: desc,
      unidade,
      tipo: texto(l["TIpo"] ?? l["Tipo"]),
      modelo: texto(l["Modelo"]),
      medida,
      dn: extrairDn(medida, desc),
      ativo: simNao(l["Ativo"]),
      emRevisao: obs !== null,
      obsRevisao: obs,
      estoqueMinimo: minimo !== null && minimo >= 0 ? minimo : 5,
      minimoDefinido: minimo !== null && minimo >= 0,
      valorUnitario: valor !== null && valor > 0 ? valor : null,
    });
  });

  // Estoque inicial por marca ----------------------------------------------------------
  const temInicialEim = new Set<string>();
  pl.Estoque_Inicial_Marca.forEach((l, i) => {
    const linha = i + 2;
    const id = texto(l["ID_Estoque_Inicial"]) ?? `(linha ${linha})`;
    const codigo = texto(l["ID_Produto"]);
    const marca = normalizarMarca(l["Marca"]);
    const qtd = numero(l["Quantidade"]);
    if (!codigo || !codigos.has(codigo)) {
      return rejeicoes.push({ aba: "Estoque_Inicial_Marca", linha, id, motivo: `produto não encontrado: ${codigo}` });
    }
    if (!marcaValida(marca)) {
      return rejeicoes.push({ aba: "Estoque_Inicial_Marca", linha, id, motivo: `marca desconhecida: ${marca}` });
    }
    temInicialEim.add(codigo);
    if (qtd === null || qtd === 0) return; // zero não gera movimento
    if (qtd < 0) {
      return rejeicoes.push({ aba: "Estoque_Inicial_Marca", linha, id, motivo: `quantidade negativa: ${qtd}` });
    }
    movimentos.push({
      origemId: `EIM:${id}`,
      codigoProduto: codigo,
      marca,
      tipo: "INICIAL",
      quantidade: qtd,
      ocorridoEm: null,
      motivo: "Estoque inicial (planilha AppSheet)",
      documento: null,
      observacoes: null,
      responsavel: null,
    });
  });

  // Contagens por marca na aba Produtos: usadas só quando o produto NÃO tem linha em Estoque_Inicial_Marca.
  pl.Produtos.forEach((l) => {
    const codigo = texto(l["ID_Produto"]);
    if (!codigo || !codigos.has(codigo)) return;
    const contagens = COLUNAS_CONTAGEM.map(([col, marca]) => [marca, numero(l[col])] as const).filter(
      ([, q]) => q !== null && q !== 0,
    );
    if (contagens.length === 0) return;
    if (temInicialEim.has(codigo)) {
      avisos.push({
        tipo: "Contagem ignorada",
        detalhe: `${codigo}: tem Estoque_Inicial_Marca e também colunas de contagem; valeu o Estoque_Inicial_Marca.`,
      });
      return;
    }
    for (const [marca, q] of contagens) {
      if (q! < 0) {
        rejeicoes.push({ aba: "Produtos", linha: 0, id: codigo, motivo: `contagem negativa ${marca}: ${q}` });
        continue;
      }
      movimentos.push({
        origemId: `CONT:${codigo}:${marca}`,
        codigoProduto: codigo,
        marca,
        tipo: "INICIAL",
        quantidade: q!,
        ocorridoEm: null,
        motivo: "Estoque inicial (contagem por marca na aba Produtos)",
        documento: null,
        observacoes: null,
        responsavel: null,
      });
    }
    avisos.push({
      tipo: "Inicial pela contagem",
      detalhe: `${codigo}: sem Estoque_Inicial_Marca; usado Contagem_* (${contagens.map(([m, q]) => `${m} ${q}`).join(", ")}).`,
    });
  });

  // Movimentações -----------------------------------------------------------------------
  pl.Movimentacoes.forEach((l, i) => {
    const linha = i + 2;
    const id = texto(l["ID_Movimentacao"]) ?? `(linha ${linha})`;
    const codigo = texto(l["ID_Produto"]);
    const tipo = tipoMovimento(l["Tipo"]);
    const qtd = numero(l["Quantidade"]);
    const marca = normalizarMarca(l["Marca"]);
    if (!codigo || !codigos.has(codigo)) {
      return rejeicoes.push({ aba: "Movimentacoes", linha, id, motivo: `produto não encontrado: ${codigo}` });
    }
    if (!tipo) return rejeicoes.push({ aba: "Movimentacoes", linha, id, motivo: `tipo desconhecido: ${texto(l["Tipo"])}` });
    if (qtd === null || qtd <= 0) return rejeicoes.push({ aba: "Movimentacoes", linha, id, motivo: `quantidade inválida: ${qtd}` });
    if (!marcaValida(marca)) return rejeicoes.push({ aba: "Movimentacoes", linha, id, motivo: `marca desconhecida: ${marca}` });
    movimentos.push({
      origemId: `MOV:${id}`,
      codigoProduto: codigo,
      marca,
      tipo,
      quantidade: qtd,
      ocorridoEm: dataCuiaba(l["Data"]),
      motivo: texto(l["Motivo"]),
      documento: texto(l["Pedido_Documento"]),
      observacoes: texto(l["Observacoes"]),
      responsavel: texto(l["Responsavel"]),
    });
  });

  // Avisos de qualidade -------------------------------------------------------------------
  const categorias = [...new Set(produtos.map((p) => p.categoria))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "");
  for (let a = 0; a < categorias.length; a++) {
    for (let b = a + 1; b < categorias.length; b++) {
      const ca = categorias[a]!;
      const cb = categorias[b]!;
      // Números diferentes (EURO 21 × EURO 23, C11 × C22) são produtos diferentes, não erro de digitação.
      const digitos = (s: string) => s.replace(/\D/g, "");
      if (digitos(ca) !== digitos(cb)) continue;
      if (distancia(semAcento(ca), semAcento(cb)) <= 1) {
        avisos.push({ tipo: "Categoria parecida", detalhe: `"${ca}" × "${cb}" — possível duplicada (não juntei).` });
      }
    }
  }

  return { marcas: [...marcas], categorias, produtos, movimentos, rejeicoes, avisos };
}

/** Distância de edição (Levenshtein) para achar categorias quase iguais. */
function distancia(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length]![b.length]!;
}

export type { Linha };
