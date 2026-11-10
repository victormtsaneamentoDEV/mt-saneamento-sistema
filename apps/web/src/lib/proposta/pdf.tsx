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
const BORDA = "#000000";

const C = StyleSheet.create({
  pagina: { paddingTop: 36, paddingBottom: 30, paddingLeft: 127, paddingRight: 124, fontFamily: "Helvetica", fontSize: 6.4, color: "#000" },
  b: { fontFamily: "Helvetica-Bold" },
  logo: { width: 200, alignSelf: "center", marginBottom: 6 },
  topo: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", height: 17, marginBottom: 3 },
  topoRotulo: { fontFamily: "Helvetica-Bold", fontSize: 8.5, marginRight: 8 },
  topoCaixa: { borderWidth: 1, borderColor: BORDA, height: 16, justifyContent: "center", alignItems: "center" },
  topoTexto: { fontFamily: "Helvetica-Bold", fontSize: 8.5 },
  linhaCampos: { flexDirection: "row" },
  rotulo: { fontFamily: "Helvetica-Bold", fontSize: 6.6, textAlign: "right", paddingRight: 3 },
  valor: { fontSize: 6.4 },
  cab: { flexDirection: "row", backgroundColor: ESCURO, borderTopWidth: 0.7, borderLeftWidth: 0.7, borderColor: BORDA },
  cabCel: { color: "#fff", fontFamily: "Helvetica-Bold", fontSize: 6.6, textAlign: "center", borderRightWidth: 0.7, borderBottomWidth: 0.7, borderColor: BORDA, height: 27, paddingHorizontal: 1 },
  linha: { flexDirection: "row", borderLeftWidth: 0.7, borderColor: BORDA },
  cel: { borderRightWidth: 0.7, borderBottomWidth: 0.7, borderColor: BORDA, minHeight: 14.9, paddingHorizontal: 2.5, paddingTop: 4.2, paddingBottom: 2, fontSize: 6.4 },
  totalRotulo: { backgroundColor: ESCURO, color: "#fff", fontFamily: "Helvetica-Bold", fontSize: 6.6, paddingVertical: 4, textAlign: "center", borderWidth: 0.7, borderColor: BORDA },
  totalValor: { fontFamily: "Helvetica-Bold", fontSize: 7.2, paddingVertical: 3.6, textAlign: "center", borderWidth: 0.7, borderColor: BORDA },
  obsTitulo: { fontFamily: "Helvetica-Bold", marginTop: 12, marginBottom: 6, fontSize: 6.8 },
  obs: { marginBottom: 3.5, fontSize: 6.4 },
});

/** Larguras das colunas em pt (somam 591 = 718 − 127), proporcionais às colunas A–K do modelo. */
const COLS: Array<{ titulo: string; w: number; alinhar: "left" | "center" | "right"; negrito?: boolean; fonte?: number; topo: number }> = [
  { titulo: "ITEM", w: 41, alinhar: "center", topo: 10 },
  { titulo: "DESCRIÇÃO", w: 168, alinhar: "left", fonte: 6.8, topo: 10 },
  { titulo: "MAT.", w: 34, alinhar: "center", negrito: true, topo: 10 },
  { titulo: "APLIC.", w: 40, alinhar: "center", topo: 10 },
  { titulo: "QTD.", w: 32, alinhar: "center", topo: 10 },
  { titulo: "UN.", w: 24, alinhar: "center", topo: 10 },
  { titulo: "VALOR UNIT.\nSEM IPI", w: 50, alinhar: "right", topo: 6.5 },
  { titulo: "IPI UNIT.\n(R$)", w: 44, alinhar: "right", topo: 6.5 },
  { titulo: "VALOR UNIT.\nCOM IPI", w: 50, alinhar: "right", topo: 6.5 },
  { titulo: "TOTAL ITEM", w: 64, alinhar: "right", negrito: true, fonte: 6.9, topo: 10 },
  { titulo: "ENTREGA\n(DIAS)", w: 44, alinhar: "center", topo: 6.5 },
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
    [44, 205],
    [52, 113],
    [74, 150],
  ];
  return (
    <View style={[C.linhaCampos, { height: altura }]}>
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
        <View style={[C.topoCaixa, { width: 46, marginRight: 26 }]}>
          <Text style={C.topoTexto}>{numero}</Text>
        </View>
        <Text style={C.topoRotulo}>DATA:</Text>
        <View style={[C.topoCaixa, { width: 46 }]}>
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
              <Text key={c.titulo} style={[C.cel, { width: c.w, textAlign: c.alinhar }, c.negrito ? C.b : {}, c.fonte ? { fontSize: c.fonte, paddingTop: 3.8 } : {}]}>
                {v}
              </Text>
            );
          })}
        </View>
      ))}
      <View style={{ flexDirection: "row", marginTop: 2 }} wrap={false}>
        <View style={{ width: 41 + 168 + 34 + 40 + 32 + 24 + 50 }} />
        <Text style={[C.totalRotulo, { width: 44 + 50 }]}>VALOR TOTAL=</Text>
        <Text style={[C.totalValor, { width: 64 }]}>{fmt.moeda(total)}</Text>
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
