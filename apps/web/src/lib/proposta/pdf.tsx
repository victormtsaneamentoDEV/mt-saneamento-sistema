/**
 * PDF da proposta (A4 EM PÉ / retrato, SEMPRE 1 página), gerado no servidor — modelo da proposta RIO+ de 15/10/2026
 * (planilha "BASE DE ORÇAMENTO", mesmo modelo da MVP Engenharia): cabeçalho da tabela cinza, "VALOR TOTAL=" escuro,
 * linhas pretas sob o nº da proposta e entre os dados da empresa e do cliente.
 * O que muda de um vendedor para outro são os dados do VENDEDOR (vêm do login).
 * Nenhuma coluna interna (custo, margem) sai no PDF.
 *
 * Medidas em pt (página 595 × 842, pedido do Victor em 11/11/2026): margens de 28 pt iguais nos dois lados (conteúdo de
 * 539 pt), linhas de 13 pt. Com muitos itens tudo encolhe na mesma proporção (fator `s`) para não passar de 1 página.
 */
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { calcularLinhas, dataCurta, EMPRESA, fmt, maiusculas, paraPdf, type DadosProposta, type LinhaCalculada } from "./dados";
import { LOGO_PNG } from "./logo";

// Sem hifenização automática (e-mails e códigos não podem ser quebrados com "-").
Font.registerHyphenationCallback((palavra) => [palavra]);

const CINZA = "#7f7f7f";
const ESCURO = "#383838";
const PRETO = "#000000";
const ALTURA_PAGINA = 842;
const MARGEM_X = 28;
const MARGEM_BAIXO = 24;
const LARGURA = 595 - 2 * MARGEM_X; // 539

/** Colunas da tabela (somam 539 = largura útil, alinhadas às margens). */
const COLS: Array<{ titulo: string; w: number; alinhar: "left" | "center" | "right"; negrito?: boolean }> = [
  { titulo: "ITEM", w: 24, alinhar: "center" },
  { titulo: "DESCRIÇÃO", w: 175, alinhar: "left" },
  { titulo: "MAT.", w: 28, alinhar: "center" },
  { titulo: "APLIC.", w: 38, alinhar: "center" },
  { titulo: "QTD.", w: 26, alinhar: "center" },
  { titulo: "UN.", w: 20, alinhar: "center" },
  { titulo: "VALOR UNIT.\nSEM IPI", w: 46, alinhar: "right" },
  { titulo: "IPI UNIT.\n(R$)", w: 38, alinhar: "right" },
  { titulo: "VALOR\nUNIT.\nCOM IPI", w: 44, alinhar: "right" },
  { titulo: "TOTAL ITEM", w: 54, alinhar: "right", negrito: true },
  { titulo: "ENTREGA\n(DIAS)", w: 46, alinhar: "center" },
];
const soma = (de: number, ate: number) => COLS.slice(de, ate).reduce((t, c) => t + c.w, 0);
const X_TOTAL = soma(0, 6); // "VALOR TOTAL=" ocupa as 3 colunas de valor unitário…
const L_TOTAL_ROTULO = soma(6, 9);
const L_TOTAL_VALOR = soma(9, 11); // …e o valor ocupa TOTAL ITEM + ENTREGA (cabe R$ 9.999.999,99)

/** Blocos de rótulo/valor (3 por linha, somam 539): [largura do rótulo, largura do valor]. */
const CAMPOS: Array<[number, number]> = [
  [48, 156],
  [60, 98],
  [72, 105], // e-mail do vendedor cabe sem passar da margem
];

/** Medidas-base (fator 1 = RIO+). */
const B = {
  topo: 26,
  logoL: 210,
  logoA: 45, // logo 1400×298 (proporção 4,7) em 210 pt de largura
  propostaA: 18,
  campoEmpresa: 14,
  campoCliente: 15.5,
  cab: 30,
  linha: 13,
  total: 24,
  obsTitulo: 20,
  obsLinha: 13,
  fonte: 6.8,
  fonteRotulo: 7,
  fonteTitulo: 10,
  fonteTotal: 8,
};

/** Quantas linhas de texto a descrição ocupa (estimativa folgada: letra maiúscula média ≈ 0,64 da fonte). */
function linhasDescricao(texto: string, fonte: number): number {
  const porLinha = Math.max(10, Math.floor((COLS[1]!.w - 6) / (fonte * 0.64)));
  return Math.max(1, Math.ceil(texto.length / porLinha));
}

/** Altura de uma linha da tabela no fator s. */
function alturaLinha(l: LinhaCalculada, s: number): number {
  return Math.max(B.linha, linhasDescricao(l.descricao, B.fonte * s) * B.fonte * 1.2 + 4.5) * s;
}

/** Menor escala aceita (Victor, 10/12/2026: "se o orçamento for mt grande assim pode deixar em 2 folhas, pq a
 *  qualidade tem q ser boa"): abaixo disso a letra fica ruim de ler, então a proposta passa para 2+ folhas. */
export const ESCALA_MINIMA = 0.7;

/** Fator de escala para tudo caber numa folha (1 = tamanho da RIO+), sem passar de ESCALA_MINIMA. */
export function fatorEscala(linhas: LinhaCalculada[]): number {
  const fixo = (s: number) =>
    (B.topo + B.logoA + 4 + B.propostaA + 1.5 + 5 * B.campoEmpresa + 1.5 + 4 * B.campoCliente + B.cab + 2 + B.total + B.obsTitulo + 5 * B.obsLinha) * s + MARGEM_BAIXO;
  // Bordas não encolhem com o fator: 0,6 pt por linha de item + as bordas grossas da tabela, do topo e dos blocos.
  const bordas = linhas.length * 0.6 + 12;
  const precisa = (s: number) => fixo(s) + bordas + linhas.reduce((t, l) => t + alturaLinha(l, s), 0);
  let s = 1;
  // Encolhe aos poucos até caber (a descrição quebra menos com letra menor).
  // Folga de 8%: bordas, quebras de linha e o espaçamento real do texto ocupam um pouco mais que a estimativa.
  while (s > ESCALA_MINIMA && precisa(s) > ALTURA_PAGINA * 0.92) s = Math.round((s - 0.01) * 100) / 100;
  return s;
}

function estilos(s: number) {
  const n = (v: number) => Math.round(v * s * 100) / 100;
  return StyleSheet.create({
    pagina: { paddingTop: n(B.topo), paddingBottom: MARGEM_BAIXO, paddingHorizontal: MARGEM_X, fontFamily: "Helvetica", fontSize: n(B.fonte), color: PRETO },
    b: { fontFamily: "Helvetica-Bold" },
    logo: { width: n(B.logoL), height: n(B.logoA), alignSelf: "center", marginBottom: n(4), objectFit: "contain" },
    topo: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", height: n(B.propostaA), borderBottomWidth: 1.5, borderColor: PRETO },
    topoRotulo: { fontFamily: "Helvetica-Bold", fontSize: n(B.fonteTitulo), marginRight: 3 },
    topoCaixa: { borderWidth: 1.2, borderBottomWidth: 0, borderColor: PRETO, height: n(B.propostaA), justifyContent: "center", alignItems: "center" },
    topoTexto: { fontFamily: "Helvetica-Bold", fontSize: n(B.fonteTitulo) },
    bloco: { borderBottomWidth: 1.5, borderColor: PRETO },
    linhaCampos: { flexDirection: "row", alignItems: "center" },
    rotulo: { fontFamily: "Helvetica-Bold", fontSize: n(B.fonteRotulo), textAlign: "right" },
    valor: { fontSize: n(B.fonte), paddingLeft: 3 },
    tabela: { borderWidth: 1.2, borderColor: PRETO, marginTop: n(2) },
    cab: { flexDirection: "row", backgroundColor: CINZA, height: n(B.cab) },
    cabCel: {
      color: "#fff",
      fontFamily: "Helvetica-Bold",
      fontSize: n(B.fonte),
      textAlign: "center",
      borderRightWidth: 0.6,
      borderColor: PRETO,
      height: n(B.cab),
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 1,
    },
    linha: { flexDirection: "row", borderTopWidth: 0.6, borderColor: PRETO },
    cel: { borderRightWidth: 0.6, borderColor: PRETO, minHeight: n(B.linha), paddingHorizontal: 2.5, justifyContent: "center" },
    celTexto: { fontSize: n(B.fonte) },
    totalLinha: { flexDirection: "row", height: n(B.total) },
    totalRotulo: { backgroundColor: ESCURO, borderWidth: 1.2, borderColor: PRETO, justifyContent: "center", alignItems: "center" },
    totalRotuloTexto: { color: "#fff", fontFamily: "Helvetica-Bold", fontSize: n(B.fonteTotal) },
    totalValor: { borderWidth: 1.2, borderLeftWidth: 0, borderColor: PRETO, justifyContent: "center", alignItems: "center" },
    totalValorTexto: { fontFamily: "Helvetica-Bold", fontSize: n(B.fonteTotal + 0.5) },
    obsTitulo: { fontFamily: "Helvetica-Bold", fontSize: n(B.fonteRotulo + 0.3), height: n(B.obsTitulo), paddingTop: n(9) },
    obs: { fontSize: n(B.fonte), height: n(B.obsLinha), paddingTop: n(3) },
  });
}
type Estilos = ReturnType<typeof estilos>;

/** "10" → "10 DIAS" (como na RIO+); "IMEDIATO" e vazio ficam como estão. */
function entregaDias(e: string | null): string {
  if (!e) return "";
  return /^\d+$/.test(e.trim()) ? `${e.trim()} DIAS` : e;
}

function celulas(l: LinhaCalculada): string[] {
  return [
    String(l.item),
    l.descricao,
    l.material,
    l.aplicacao,
    fmt.qtd(l.quantidade),
    l.unidade,
    fmt.decimal(l.precoSemIpi),
    fmt.ipi(l.ipiUnitario),
    fmt.decimal(l.precoComIpi),
    fmt.decimal(l.total),
    entregaDias(l.entrega),
  ];
}

/** Uma linha com 3 pares rótulo/valor (rótulo em negrito alinhado à direita, valor normal). */
function TresCampos({ C, campos, altura }: { C: Estilos; campos: Array<[string, string] | null>; altura: number }) {
  return (
    <View style={[C.linhaCampos, { minHeight: altura }]}>
      {CAMPOS.map(([wr, wv], i) => {
        const c = campos[i];
        return (
          <View key={i} style={{ flexDirection: "row", width: wr + wv, alignItems: "center" }}>
            <Text style={[C.rotulo, { width: wr }]}>{c ? c[0] : ""}</Text>
            <Text style={[C.valor, { width: wv }]}>{c ? c[1] : ""}</Text>
          </View>
        );
      })}
    </View>
  );
}

function Observacoes({ C, d }: { C: Estilos; d: DadosProposta }) {
  const linhas: Array<[string, string]> = [
    ["1) - PRAZO DE ENTREGA: ", `${d.prazoEntrega};`],
    ["2) - CONDIÇÕES DE PAGAMENTO: ", `${d.condicaoPagamento};`],
    ["3) - FRETE: ", `${d.frete};`],
    ["4) - IMPOSTOS: ", `${d.impostos};`],
    ["5) - VALIDADE: ", `${String(d.validadeDias).padStart(2, "0")} DIAS DA EMISSÃO DA PROPOSTA.`],
  ];
  return (
    <View>
      <Text style={C.obsTitulo}>OBSERVAÇÕES:</Text>
      {linhas.map(([r, v]) => (
        <Text key={r} style={C.obs}>
          <Text style={C.b}>{r}</Text>
          {v}
        </Text>
      ))}
    </View>
  );
}

function Proposta({ d: original, ajuste = 1 }: { d: DadosProposta; ajuste?: number }) {
  // PDF: tudo em maiúsculas e itens sem "DN"/"PN" (a tela do sistema mostra o texto original).
  const d = paraPdf(original);
  const { linhas, total } = calcularLinhas(d.itens);
  const s = Math.max(ESCALA_MINIMA, Math.round(fatorEscala(linhas) * ajuste * 100) / 100);
  const C = estilos(s);
  const n = (v: number) => v * s;
  const numero = d.numeroExibido;
  // A RIO+ não tem linha de OBRA: quando houver, vai junto da entrega.
  const entrega = [d.cliente.entregaLocal, d.cliente.obra ? `OBRA: ${d.cliente.obra}` : ""].filter(Boolean).join(" — ");
  const ce = n(B.campoEmpresa);
  const cc = n(B.campoCliente);
  return (
    // A4 em pé fixo. Sem wrap={false} (ele faz a página crescer conforme o conteúdo): o fator s encolhe tudo para
    // caber numa folha; proposta muito grande (escala mínima) quebra em mais folhas, com o cabeçalho da tabela repetido.
    <Page size="A4" orientation="portrait" style={C.pagina}>
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <Image src={LOGO_PNG} style={C.logo} />
      <View style={C.topo}>
        <Text style={C.topoRotulo}>PROPOSTA Nº:</Text>
        <View style={[C.topoCaixa, { width: 40, marginRight: 24 }]}>
          <Text style={C.topoTexto}>{numero}</Text>
        </View>
        <Text style={C.topoRotulo}>DATA:</Text>
        <View style={[C.topoCaixa, { width: 50 }]}>
          <Text style={C.topoTexto}>{dataCurta(d.emitidoEm)}</Text>
        </View>
      </View>

      <View style={C.bloco}>
        <TresCampos C={C} altura={ce} campos={[["OFERENTE:", EMPRESA.razao], ["CIDADE:", maiusculas(EMPRESA.cidade)], ["VENDEDOR:", d.vendedor.nome]]} />
        <TresCampos C={C} altura={ce} campos={[["ENDEREÇO:", maiusculas(EMPRESA.endereco)], ["BAIRRO:", maiusculas(EMPRESA.bairro)], ["CELULAR:", d.vendedor.celular]]} />
        <TresCampos C={C} altura={ce} campos={[["CEP:", EMPRESA.cep], ["TELEFONE:", EMPRESA.telefone], ["E-MAIL:", d.vendedor.email]]} />
        <TresCampos C={C} altura={ce} campos={[["CNPJ:", EMPRESA.cnpj], ["INSCR. EST.:", EMPRESA.ie], ["CONSUMO/REVENDA:", d.finalidade]]} />
        <TresCampos C={C} altura={ce} campos={[["E-MAIL:", EMPRESA.email], null, null]} />
      </View>

      <TresCampos C={C} altura={cc} campos={[["CLIENTE:", d.cliente.nome], ["CNPJ / CPF:", d.cliente.documento], ["I.E. / RG:", d.cliente.ie]]} />
      <TresCampos C={C} altura={cc} campos={[["ENTREGA:", entrega], ["ENDEREÇO:", d.cliente.endereco], ["CIDADE:", d.cliente.cidade]]} />
      <TresCampos C={C} altura={cc} campos={[["TELEFONE:", d.cliente.telefone], ["CELULAR:", d.cliente.celular], ["ESTADO:", d.cliente.uf]]} />
      <TresCampos C={C} altura={cc} campos={[["CONTATO:", d.cliente.contato], ["E-MAIL:", d.cliente.email], null]} />

      <View style={C.tabela}>
        <View style={C.cab} fixed>
          {COLS.map((c, i) => (
            <View key={c.titulo} style={[C.cabCel, { width: c.w }, i === COLS.length - 1 ? { borderRightWidth: 0 } : {}]}>
              <Text>{c.titulo}</Text>
            </View>
          ))}
        </View>
        {linhas.map((l) => (
          <View key={l.item} style={C.linha} wrap={false}>
            {celulas(l).map((v, i) => {
              const c = COLS[i]!;
              return (
                <View key={c.titulo} style={[C.cel, { width: c.w, minHeight: alturaLinha(l, s) }, i === COLS.length - 1 ? { borderRightWidth: 0 } : {}]}>
                  <Text style={[C.celTexto, { textAlign: c.alinhar }, c.negrito ? C.b : {}]}>{v}</Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>
      <View style={C.totalLinha}>
        <View style={{ width: X_TOTAL }} />
        <View style={[C.totalRotulo, { width: L_TOTAL_ROTULO }]}>
          <Text style={C.totalRotuloTexto}>VALOR TOTAL=</Text>
        </View>
        <View style={[C.totalValor, { width: L_TOTAL_VALOR }]}>
          <Text style={C.totalValorTexto}>{fmt.moeda(total)}</Text>
        </View>
      </View>
      <Observacoes C={C} d={d} />
    </Page>
  );
}

export function DocumentoProposta({ d, ajuste = 1 }: { d: DadosProposta; ajuste?: number }) {
  return (
    <Document title={`PROPOSTA ${d.numeroExibido}`} author="MT Saneamento" creator="Sistema MT Saneamento" language="pt-BR">
      <Proposta d={d} ajuste={ajuste} />
    </Document>
  );
}

/** Quantas páginas o PDF gerado tem (conta os objetos "/Type /Page", sem o "/Pages"). */
function paginas(pdf: Buffer): number {
  return (pdf.toString("latin1").match(/\/Type\s*\/Page(?![a-z])/g) ?? []).length;
}

/** 1 folha sempre que der (Victor, 10/12/2026): a altura é estimada antes; se mesmo assim passar de 1 página,
 *  encolhe mais 4% e gera de novo — mas só até ESCALA_MINIMA; proposta muito grande sai em 2+ folhas legíveis. */
export async function gerarPdfProposta(d: DadosProposta): Promise<Buffer> {
  const fator = fatorEscala(calcularLinhas(paraPdf(d).itens).linhas);
  let ajuste = 1;
  let pdf = await renderToBuffer(<DocumentoProposta d={d} ajuste={ajuste} />);
  for (let i = 0; i < 12 && paginas(pdf) > 1 && fator * ajuste > ESCALA_MINIMA; i++) {
    ajuste = Math.round((ajuste - 0.04) * 100) / 100;
    pdf = await renderToBuffer(<DocumentoProposta d={d} ajuste={ajuste} />);
  }
  return pdf;
}

/** Largura útil (para testes). */
export const LARGURA_CONTEUDO = LARGURA;
