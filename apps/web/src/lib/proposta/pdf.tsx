/**
 * PDF da proposta (A4 paisagem), gerado no servidor — modelo único da MT
 * (planilha Google "Modelo Proposta MT Saneamento", aba "Modelo de Proposta"; mesma base do PDF enviado à Brasil Infra).
 * O que muda de um vendedor para outro são os dados do VENDEDOR (vêm do login).
 * Nenhuma coluna interna (custo, margem) sai no PDF.
 *
 * Medidas (pt, página 842 × 595): tabela de x=127 a x=718; linhas de 14,9 pt; rótulos alinhados à direita;
 * cabeçalho da tabela e "VALOR TOTAL=" em #3b3737 (cor do modelo); logo ~200 pt centralizado.
 */
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { calcularLinhas, dataCurta, EMPRESA, fmt, type DadosProposta, type LinhaCalculada } from "./dados";
import { LOGO_PNG } from "./logo";

// Sem hifenização automática (e-mails e códigos não podem ser quebrados com "-").
Font.registerHyphenationCallback((palavra) => [palavra]);

const ESCURO = "#3b3737";

/** Margens laterais menores (pedido do Victor): conteúdo de 28 a 814 pt (786 pt de largura). */
const MARGEM = 28;
const LARGURA = 842 - 2 * MARGEM;
/** Escala horizontal em relação ao desenho original (591 pt de largura). */
const K = LARGURA / 591;
/** Escala das letras e alturas (leitura melhor, ainda cabe numa folha). */
const F = 1.22;
const w = (n: number) => Math.round(n * K * 10) / 10;
const f = (n: number) => Math.round(n * F * 10) / 10;
const BORDA = "#000000";

const C = StyleSheet.create({
  pagina: { paddingTop: 26, paddingBottom: 26, paddingLeft: MARGEM, paddingRight: MARGEM, fontFamily: "Helvetica", fontSize: f(6.4), color: "#000" },
  b: { fontFamily: "Helvetica-Bold" },
  logo: { width: 210, alignSelf: "center", marginBottom: 6 },
  topo: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", height: f(17), marginBottom: 4 },
  topoRotulo: { fontFamily: "Helvetica-Bold", fontSize: f(8.5), marginRight: 8 },
  topoCaixa: { borderWidth: 1, borderColor: BORDA, height: f(16), justifyContent: "center", alignItems: "center" },
  topoTexto: { fontFamily: "Helvetica-Bold", fontSize: f(8.5) },
  // minHeight (e não height): nome de cliente comprido quebra em 2 linhas sem encavalar na linha de baixo.
  linhaCampos: { flexDirection: "row", paddingBottom: 2 },
  rotulo: { fontFamily: "Helvetica-Bold", fontSize: f(6.6), textAlign: "right", paddingRight: 3 },
  valor: { fontSize: f(6.4) },
  cab: { flexDirection: "row", backgroundColor: ESCURO, borderTopWidth: 0.7, borderLeftWidth: 0.7, borderColor: BORDA },
  cabCel: { color: "#fff", fontFamily: "Helvetica-Bold", fontSize: f(6.6), textAlign: "center", borderRightWidth: 0.7, borderBottomWidth: 0.7, borderColor: BORDA, height: f(27), paddingHorizontal: 1 },
  linha: { flexDirection: "row", borderLeftWidth: 0.7, borderColor: BORDA },
  cel: { borderRightWidth: 0.7, borderBottomWidth: 0.7, borderColor: BORDA, minHeight: f(14.9), paddingHorizontal: 3, paddingTop: f(4.2), paddingBottom: 2, fontSize: f(6.4) },
  totalRotulo: { backgroundColor: ESCURO, color: "#fff", fontFamily: "Helvetica-Bold", fontSize: f(6.6), paddingVertical: f(4), textAlign: "center", borderWidth: 0.7, borderColor: BORDA },
  totalValor: { fontFamily: "Helvetica-Bold", fontSize: f(7.2), paddingVertical: f(3.6), textAlign: "center", borderWidth: 0.7, borderColor: BORDA },
  obsTitulo: { fontFamily: "Helvetica-Bold", marginTop: 14, marginBottom: 6, fontSize: f(6.8) },
  obs: { marginBottom: 4, fontSize: f(6.4) },
});

/** Larguras das colunas (desenho original em 591 pt, escalado para a largura nova), proporcionais às colunas A–K do modelo. */
const COLS: Array<{ titulo: string; w: number; alinhar: "left" | "center" | "right"; negrito?: boolean; fonte?: number; topo: number }> = [
  { titulo: "ITEM", w: w(41), alinhar: "center", topo: f(10) },
  { titulo: "DESCRIÇÃO", w: w(168), alinhar: "left", fonte: f(6.8), topo: f(10) },
  { titulo: "MAT.", w: w(34), alinhar: "center", negrito: true, topo: f(10) },
  { titulo: "APLIC.", w: w(40), alinhar: "center", topo: f(10) },
  { titulo: "QTD.", w: w(32), alinhar: "center", topo: f(10) },
  { titulo: "UN.", w: w(24), alinhar: "center", topo: f(10) },
  { titulo: "VALOR UNIT.\nSEM IPI", w: w(50), alinhar: "right", topo: f(6.5) },
  { titulo: "IPI UNIT.\n(R$)", w: w(44), alinhar: "right", topo: f(6.5) },
  { titulo: "VALOR UNIT.\nCOM IPI", w: w(50), alinhar: "right", topo: f(6.5) },
  { titulo: "TOTAL ITEM", w: w(64), alinhar: "right", negrito: true, fonte: f(6.9), topo: f(10) },
  { titulo: "ENTREGA\n(DIAS)", w: w(44), alinhar: "center", topo: f(6.5) },
];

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
    l.entrega ?? "",
  ];
}

/** Uma linha com 3 pares rótulo/valor; os rótulos ficam alinhados à direita nas posições do modelo. */
function TresCampos({ campos, altura, negritoValor }: { campos: Array<[string, string] | null>; altura: number; negritoValor?: boolean[] }) {
  const larg: Array<[number, number]> = [
    [w(44), w(205)],
    [w(52), w(113)],
    [w(74), w(148)],
  ];
  return (
    <View style={[C.linhaCampos, { minHeight: f(altura) }]}>
      {larg.map(([wr, wv], i) => {
        const c = campos[i];
        return (
          <View key={i} style={{ flexDirection: "row", width: wr + wv }}>
            <Text style={[C.rotulo, { width: wr }]}>{c ? c[0] : ""}</Text>
            <Text style={[C.valor, { width: wv }, negritoValor?.[i] ? C.b : {}]}>{c ? c[1] : ""}</Text>
          </View>
        );
      })}
    </View>
  );
}

function Observacoes({ d }: { d: DadosProposta }) {
  const linhas: Array<[string, string]> = [
    ["1) - Prazo de Entrega: ", `${d.prazoEntrega};`],
    ["2) - Condições de Pagamento: ", `${d.condicaoPagamento};`],
    ["3) - Frete: ", `${d.frete};`],
    ["4) - Impostos: ", `${d.impostos};`],
    ["5) - Validade: ", `${String(d.validadeDias).padStart(2, "0")} dias da emissão da proposta.`],
  ];
  return (
    <View wrap={false}>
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

function Proposta({ d }: { d: DadosProposta }) {
  const { linhas, total } = calcularLinhas(d.itens);
  const numero = `${fmt.numero(d.numero)}${d.versao > 1 ? `-R${d.versao - 1}` : ""}`;
  const telCel = [d.cliente.telefone, d.cliente.celular].filter(Boolean).join(" / ");
  const empresaNegrito = [true, true, false];
  return (
    <Page size="A4" orientation="landscape" style={C.pagina}>
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <Image src={LOGO_PNG} style={C.logo} />
      <View style={C.topo}>
        <Text style={C.topoRotulo}>PROPOSTA Nº:</Text>
        <View style={[C.topoCaixa, { width: w(46), marginRight: w(26) }]}>
          <Text style={C.topoTexto}>{numero}</Text>
        </View>
        <Text style={C.topoRotulo}>DATA:</Text>
        <View style={[C.topoCaixa, { width: w(46) }]}>
          <Text style={C.topoTexto}>{dataCurta(d.emitidoEm)}</Text>
        </View>
      </View>

      <TresCampos altura={12.7} negritoValor={empresaNegrito} campos={[["OFERENTE:", EMPRESA.razao], ["CIDADE:", EMPRESA.cidade], ["VENDEDOR:", d.vendedor.nome]]} />
      <TresCampos altura={12.7} negritoValor={empresaNegrito} campos={[["ENDEREÇO:", EMPRESA.endereco], ["BAIRRO:", EMPRESA.bairro], ["CELULAR:", d.vendedor.celular]]} />
      <TresCampos altura={12.7} negritoValor={empresaNegrito} campos={[["CEP:", EMPRESA.cep], ["TELEFONE:", EMPRESA.telefone], ["E-MAIL:", d.vendedor.email]]} />
      <TresCampos altura={12.7} negritoValor={empresaNegrito} campos={[["CNPJ:", EMPRESA.cnpj], ["INSCR. EST.:", EMPRESA.ie], ["CONSUMO/REVENDA:", d.finalidade]]} />
      <TresCampos altura={14} negritoValor={empresaNegrito} campos={[["E-MAIL:", EMPRESA.email], null, null]} />

      <TresCampos altura={14.3} campos={[["CLIENTE:", d.cliente.nome], ["CNPJ / CPF:", d.cliente.documento], ["I.E. / RG:", d.cliente.ie]]} />
      <TresCampos altura={14.3} campos={[["ENTREGA:", d.cliente.entregaLocal], ["ENDEREÇO:", d.cliente.endereco], ["CIDADE:", d.cliente.cidade]]} />
      <TresCampos altura={14.3} campos={[["OBRA:", d.cliente.obra], ["TEL/CEL:", telCel], ["ESTADO:", d.cliente.uf]]} />
      <TresCampos altura={13} campos={[["CONTATO:", d.cliente.contato], ["E-MAIL:", d.cliente.email], null]} />

      <View style={C.cab} fixed>
        {COLS.map((c) => (
          <Text key={c.titulo} style={[C.cabCel, { width: c.w, paddingTop: c.topo }]}>
            {c.titulo}
          </Text>
        ))}
      </View>
      {linhas.map((l) => (
        <View key={l.item} style={C.linha} wrap={false}>
          {celulas(l).map((v, i) => {
            const c = COLS[i]!;
            return (
              <Text key={c.titulo} style={[C.cel, { width: c.w, textAlign: c.alinhar }, c.negrito ? C.b : {}, c.fonte ? { fontSize: c.fonte, paddingTop: f(3.8) } : {}]}>
                {v}
              </Text>
            );
          })}
        </View>
      ))}
      <View style={{ flexDirection: "row", marginTop: 2 }} wrap={false}>
        <View style={{ width: w(41 + 168 + 34 + 40 + 32 + 24 + 50) }} />
        <Text style={[C.totalRotulo, { width: w(44 + 50) }]}>VALOR TOTAL=</Text>
        <Text style={[C.totalValor, { width: w(64) }]}>{fmt.moeda(total)}</Text>
      </View>
      <Observacoes d={d} />
    </Page>
  );
}

export function DocumentoProposta({ d }: { d: DadosProposta }) {
  return (
    <Document title={`PROPOSTA ${fmt.numero(d.numero)}`} author="MT Saneamento" creator="Sistema MT Saneamento" language="pt-BR">
      <Proposta d={d} />
    </Document>
  );
}

export function gerarPdfProposta(d: DadosProposta): Promise<Buffer> {
  return renderToBuffer(<DocumentoProposta d={d} />);
}
