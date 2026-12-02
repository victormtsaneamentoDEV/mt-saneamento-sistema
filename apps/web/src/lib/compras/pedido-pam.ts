import "server-only";
import JSZip from "jszip";
import { MODELO_PEDIDO_XLSX } from "./modelo-arquivos";

/** Linha da tabela PAM (aba "TABELA DE PREÇO PAM", colunas A–N como na planilha da PAM). */
export interface ItemTabelaPam {
  codigo: string;
  item: number | null;
  grupo: string | null;
  figura: string | null;
  usina: string | null;
  aplicacao: string | null;
  ncm: string | null;
  unidade: string | null;
  peso: number | null;
  icms: number | null; // fração (0,07)
  ipi: number | null; // fração (0,0325)
  semIpi: number | null;
  comIpi: number | null;
}

export interface LinhaPedido {
  codigo: string;
  quantidade: number;
  /** Desconto próprio do item (Victor, 26/11/2026); vazio = desconto do pedido. */
  desconto?: number | null;
}

export interface DadosPedido {
  /** "033/2026" */
  numero: string;
  data: Date;
  desconto: number; // 0,09
  condicoes: string;
  itens: LinhaPedido[];
}

/** Valores calculados (os mesmos das fórmulas da planilha): servem para o PDF e para os valores guardados no Excel. */
export interface LinhaCalculada {
  item: number;
  codigo: string;
  figura: string;
  quantidade: number;
  peso: number | null;
  tabela: number | null; // R$ c/ IPI da tabela
  precoUnit: number | null; // com desconto
  desconto: number; // o deste item
  totalKg: number | null;
  totalR: number | null;
  /** Unidade da tabela PAM ("M" nos tubos ponta-bolsa). */
  unidade: string | null;
}

/** Título da coluna de quantidade: "QUANTIDADE (METROS)" quando o pedido é só de itens em metro (tubos; Victor, 02/12/2026). */
export function tituloQuantidade(linhas: Pick<LinhaCalculada, "unidade">[]): string {
  return linhas.length > 0 && linhas.every((l) => l.unidade === "M") ? "QUANTIDADE (METROS)" : "QUANTIDADE";
}

export function calcularPedido(itens: LinhaPedido[], tabela: Map<string, ItemTabelaPam>, desconto: number) {
  const linhas: LinhaCalculada[] = itens.map((l, i) => {
    const t = tabela.get(l.codigo);
    const d = l.desconto ?? desconto;
    const preco = t?.comIpi == null ? null : t.comIpi - t.comIpi * d;
    return {
      item: i + 1,
      codigo: l.codigo,
      figura: t?.figura ?? "",
      quantidade: l.quantidade,
      peso: t?.peso ?? null,
      tabela: t?.comIpi ?? null,
      precoUnit: preco,
      desconto: d,
      totalKg: t?.peso == null ? null : t.peso * l.quantidade,
      totalR: preco == null ? null : preco * l.quantidade,
      unidade: t?.unidade ?? null,
    };
  });
  const pesoKg = linhas.reduce((a, l) => a + (l.totalKg ?? 0), 0);
  const total = linhas.reduce((a, l) => a + (l.totalR ?? 0), 0);
  const semDesconto = linhas.reduce((a, l) => a + (l.tabela ?? 0) * l.quantidade, 0);
  return { linhas, pesoKg, total, semDesconto };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const txt = (ref: string, s: number | string, valor: string) =>
  `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(valor)}</t></is></c>`;
const num = (ref: string, s: number | string, v: number | null) => (v === null ? `<c r="${ref}" s="${s}"/>` : `<c r="${ref}" s="${s}"><v>${v}</v></c>`);
/** Código só com números vira número (igual à planilha da PAM, para o PROCV casar). */
const codigoCelula = (ref: string, s: number | string, codigo: string) =>
  /^\d+$/.test(codigo) ? `<c r="${ref}" s="${s}"><v>${Number(codigo)}</v></c>` : txt(ref, s, codigo);
/** Data do Excel (número de série). */
const serialExcel = (d: Date) => {
  const local = new Date(d.toLocaleString("en-US", { timeZone: "America/Cuiaba" }));
  return Math.floor((Date.UTC(local.getFullYear(), local.getMonth(), local.getDate()) - Date.UTC(1899, 11, 30)) / 86400000);
};

/** Estilos (s=) de cada coluna de uma linha modelo. */
function estilosDaLinha(linha: string): Record<string, string> {
  const r: Record<string, string> = {};
  for (const m of linha.matchAll(/<c r="([A-Z]+)\d+" s="(\d+)"/g)) r[m[1]!] = m[2]!;
  return r;
}

/** Gera o .xlsx do pedido no modelo da MT: aba do pedido com fórmulas (PROCV) + aba com a tabela PAM vigente. */
export async function gerarExcelPedido(dados: DadosPedido, tabela: ItemTabelaPam[]): Promise<Buffer> {
  if (!dados.itens.length) throw new Error("Pedido sem itens.");
  const zip = await JSZip.loadAsync(Buffer.from(MODELO_PEDIDO_XLSX, "base64"));
  const mapa = new Map(tabela.map((t) => [t.codigo, t]));
  const calc = calcularPedido(dados.itens, mapa, dados.desconto);

  // ---- Aba da tabela PAM (sheet1): linha 31 é o modelo de estilo; dados a partir dela.
  let s1 = await zip.file("xl/worksheets/sheet1.xml")!.async("string");
  const modelo31 = s1.match(/<row r="31"[^>]*>[\s\S]*?<\/row>/)![0];
  const st1 = estilosDaLinha(modelo31);
  const ultimaTab = 30 + tabela.length;
  const linhasTab = tabela
    .map((t, i) => {
      const r = 31 + i;
      return (
        `<row r="${r}" spans="1:14">` +
        codigoCelula(`A${r}`, st1.A!, t.codigo) +
        num(`B${r}`, st1.B!, t.item) +
        txt(`C${r}`, st1.C!, t.grupo ?? "") +
        txt(`D${r}`, st1.D!, t.figura ?? "") +
        codigoCelula(`E${r}`, st1.E!, t.codigo) +
        txt(`F${r}`, st1.F!, t.usina ?? "") +
        txt(`G${r}`, st1.G!, t.aplicacao ?? "") +
        txt(`H${r}`, st1.H!, t.ncm ?? "") +
        txt(`I${r}`, st1.I!, t.unidade ?? "") +
        num(`J${r}`, st1.J!, t.peso) +
        num(`K${r}`, st1.K!, t.icms === null ? null : Math.round(t.icms * 10000) / 100) +
        num(`L${r}`, st1.L!, t.ipi === null ? null : Math.round(t.ipi * 10000) / 100) +
        num(`M${r}`, st1.M!, t.semIpi) +
        num(`N${r}`, st1.N!, t.comIpi) +
        `</row>`
      );
    })
    .join("");
  s1 = s1
    .replace(modelo31, linhasTab)
    .replace(/<dimension ref="[^"]+"\/>/, `<dimension ref="A1:N${ultimaTab}"/>`)
    .replace(/<autoFilter ref="B30:N31"/, `<autoFilter ref="B30:N${ultimaTab}"`);
  zip.file("xl/worksheets/sheet1.xml", s1);

  // ---- Aba do pedido (sheet2).
  let s2 = await zip.file("xl/worksheets/sheet2.xml")!.async("string");
  const n = dados.itens.length;
  const ultimaItem = 4 + n;
  const delta = 5 + n - 126; // rodapé (linha 126 do modelo) vai para logo depois do último item

  // Data fixa (o modelo tinha HOJE(), que muda toda vez que abre) e número do pedido.
  s2 = s2.replace(/<c r="A2" s="(\d+)"><f ca="1">TODAY\(\)<\/f><v>\d+<\/v><\/c>/, `<c r="A2" s="$1"><v>${serialExcel(dados.data)}</v></c>`);
  s2 = s2.replace(/<c r="A3" s="(\d+)" t="s"><v>\d+<\/v><\/c>/, (_, s) => txt("A3", s, `PEDIDO DE COMPRA Nº ${dados.numero}`));
  const pct = `${Math.round(dados.desconto * 10000) / 100}`.replace(".", ",");
  const porItem = calc.linhas.some((l) => Math.abs(l.desconto - dados.desconto) > 1e-9);
  s2 = s2.replace(/<c r="D4" s="(\d+)" t="s"><v>\d+<\/v><\/c>/, (_, st) => txt("D4", st, tituloQuantidade(calc.linhas)));
  // Logo do cabeçalho (&C&G) no centro de verdade: margem direita igual à esquerda (Victor, 02/12/2026).
  s2 = s2.replace(/<pageMargins left="([\d.]+)" right="[\d.]+"/, '<pageMargins left="$1" right="$1"');
  s2 = s2.replace(/<c r="K4" s="(\d+)" t="s"><v>\d+<\/v><\/c>/, (_, s) => txt("K4", s, porItem ? "DESCONTO POR ITEM" : `DESCONTO DE ${pct}%`));

  // Linhas dos itens a partir da linha 5 do modelo.
  const modelo5 = s2.match(/<row r="5"[^>]*>[\s\S]*?<\/row>/)![0];
  const st2 = estilosDaLinha(modelo5);
  const faixa = `'TABELA DE PREÇO PAM'!$A$31:$N$${ultimaTab}`;
  const procv = (r: number, col: number) => `IFERROR(VLOOKUP($B${r},${esc(faixa)},${col},0)," ")`;
  const f = (ref: string, s: string, formula: string, v: number | string | null) =>
    v === null || v === ""
      ? `<c r="${ref}" s="${s}" t="str"><f>${formula}</f><v> </v></c>`
      : typeof v === "string"
        ? `<c r="${ref}" s="${s}" t="str"><f>${formula}</f><v>${esc(v)}</v></c>`
        : `<c r="${ref}" s="${s}"><f>${formula}</f><v>${v}</v></c>`;
  const linhasItens = calc.linhas
    .map((l) => {
      const r = 4 + l.item;
      const k = l.tabela === null ? null : l.tabela * l.desconto;
      return (
        `<row r="${r}" spans="1:17" ht="15.6">` +
        num(`A${r}`, st2.A!, l.item) +
        codigoCelula(`B${r}`, st2.B!, l.codigo) +
        f(`C${r}`, st2.C!, procv(r, 4), l.figura) +
        num(`D${r}`, st2.D!, l.quantidade) +
        f(`E${r}`, st2.E!, procv(r, 10), l.peso) +
        f(`F${r}`, st2.F!, `L${r}`, l.precoUnit) +
        f(`G${r}`, st2.G!, `IFERROR(E${r}*D${r}," ")`, l.totalKg) +
        f(`H${r}`, st2.H!, `IFERROR(F${r}*D${r}," ")`, l.totalR) +
        `<c r="I${r}" s="${st2.I}"/>` +
        f(`J${r}`, st2.J!, procv(r, 14), l.tabela) +
        f(`K${r}`, st2.K!, `J${r}*${l.desconto}`, k) +
        f(`L${r}`, st2.L!, `J${r}-K${r}`, l.precoUnit) +
        f(`M${r}`, st2.M!, `L${r}*D${r}`, l.totalR) +
        f(`N${r}`, st2.N!, `J${r}*D${r}`, l.tabela === null ? null : l.tabela * l.quantidade) +
        `</row>`
      );
    })
    .join("");

  // Rodapé: linhas 126..131 do modelo descem/sobem para logo depois dos itens; fórmulas acompanham.
  const mover = (texto: string) =>
    texto.replace(/(\$?)([A-Z]{1,2})(\$?)(\d+)(?![\d(])/g, (m, d1, col, d2, row) => {
      const rn = Number(row);
      if (rn >= 126) return `${d1}${col}${d2}${rn + delta}`;
      if (rn === 125) return `${d1}${col}${d2}${ultimaItem}`;
      return m;
    });
  s2 = s2.replace(/<row r="(\d+)"[^>]*>[\s\S]*?<\/row>/g, (linha, r) => {
    if (Number(r) < 126) return linha;
    let out = linha
      .replace(/<row r="(\d+)"/, (_, x) => `<row r="${Number(x) + delta}"`)
      .replace(/ r="([A-Z]+)(\d+)"/g, (_, c, x) => ` r="${c}${Number(x) + delta}"`)
      .replace(/<f>(.*?)<\/f>/g, (_, fo) => `<f>${mover(fo)}</f>`);
    // Valores guardados dos totais (o Excel recalcula ao abrir; o valor guardado serve para quem só visualiza).
    const tot: Record<string, number> = {
      [`G${126 + delta}`]: calc.pesoKg,
      [`G${127 + delta}`]: calc.pesoKg / 1000,
      [`G${128 + delta}`]: calc.total,
      [`M${126 + delta}`]: calc.total,
      [`N${126 + delta}`]: calc.semDesconto,
      [`N${127 + delta}`]: calc.semDesconto - calc.total,
    };
    out = out.replace(/<c r="([A-Z]+\d+)"([^>]*)><f>(.*?)<\/f><v>[^<]*<\/v><\/c>/g, (m, ref, attrs, fo) =>
      ref in tot ? `<c r="${ref}"${attrs}><f>${fo}</f><v>${tot[ref]}</v></c>` : m,
    );
    if (Number(r) === 129) out = out.replace(/<c r="A(\d+)" s="(\d+)"\/>/, (_, x, s) => txt(`A${x}`, s, dados.condicoes));
    return out;
  });
  s2 = s2.replace(/<mergeCell ref="([A-Z]+)(\d+):([A-Z]+)(\d+)"\/>/g, (m, c1, r1, c2, r2) =>
    Number(r1) >= 126 ? `<mergeCell ref="${c1}${Number(r1) + delta}:${c2}${Number(r2) + delta}"/>` : m,
  );
  s2 = s2
    .replace(/<dimension ref="[^"]+"\/>/, `<dimension ref="A1:Q${131 + delta}"/>`)
    .replace(/<selection [^>]*\/>/, '<selection activeCell="B5" sqref="B5"/>');
  // Só agora entram os itens (antes, o rodapé já foi para o lugar; assim nenhum item é confundido com rodapé).
  s2 = s2.replace(modelo5, linhasItens);
  zip.file("xl/worksheets/sheet2.xml", s2);

  let wb = await zip.file("xl/workbook.xml")!.async("string");
  wb = wb
    .replace(/\$A\$1:\$H\$131/, `$A$1:$H$${131 + delta}`)
    .replace(/\$B\$30:\$N\$31/, `$B$30:$N$${ultimaTab}`);
  zip.file("xl/workbook.xml", wb);

  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}
