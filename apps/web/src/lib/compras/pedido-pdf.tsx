import "server-only";
/**
 * PDF do pedido de compra PAM no modelo da MT (planilha "PEDIDO DE COMPRA", área de impressão A:H):
 * logo no topo e endereço/telefone/site no pé de toda página, data, "PEDIDO DE COMPRA Nº", tabela com cabeçalho azul,
 * totais (peso kg/ton e valor) e condições gerais. As colunas internas (valor de tabela, desconto) não saem no PDF.
 */
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { CABECALHO_PNG, RODAPE_PNG } from "./modelo-arquivos";
import { tituloQuantidade, type LinhaCalculada } from "./pedido-pam";

Font.registerHyphenationCallback((palavra) => [palavra]);

const AZUL = "#bdd7ee";
const BORDA = "#000000";
const MARGEM_X = 24;
const LARGURA = 595 - 2 * MARGEM_X; // 547

const COLS: Array<{ titulo: string; w: number; alinhar: "left" | "center" | "right" }> = [
  { titulo: "ITEM", w: 30, alinhar: "center" },
  { titulo: "CÓDIGO SAP", w: 66, alinhar: "center" },
  { titulo: "DESCRIÇÃO (FIGURA SAP)", w: 151, alinhar: "left" },
  { titulo: "QUANTIDADE", w: 56, alinhar: "center" },
  { titulo: "PESO UNITÁRIO (KG)", w: 58, alinhar: "center" },
  { titulo: "PREÇO UNITÁRIO (R$)", w: 62, alinhar: "center" },
  { titulo: "TOTAL UNITÁRIO (KG)", w: 58, alinhar: "center" },
  { titulo: "TOTAL UNITÁRIO (R$)", w: 66, alinhar: "right" },
];

const n2 = (v: number | null) => (v === null ? "" : v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const q = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 3 });

const st = StyleSheet.create({
  pagina: { paddingTop: 92, paddingBottom: 70, paddingHorizontal: MARGEM_X, fontSize: 8.5, fontFamily: "Helvetica" },
  // Logo centralizada (Victor, 02/12/2026).
  cab: { position: "absolute", top: 14, left: (595 - 280) / 2, width: 280, height: 77 },
  rod: { position: "absolute", bottom: 10, left: MARGEM_X, width: LARGURA, height: 41 },
  data: { fontSize: 10, marginBottom: 3 },
  titulo: { fontSize: 13, fontFamily: "Helvetica-Bold", marginBottom: 6 },
  linha: { flexDirection: "row", borderLeftWidth: 0.6, borderColor: BORDA },
  celula: { borderRightWidth: 0.6, borderBottomWidth: 0.6, borderColor: BORDA, paddingHorizontal: 2.5, paddingVertical: 2 },
  th: { backgroundColor: AZUL, fontFamily: "Helvetica-Bold", fontSize: 7.5, textAlign: "center", justifyContent: "center", paddingVertical: 4 },
  totais: { marginLeft: COLS.slice(0, 3).reduce((a, c) => a + c.w, 0), backgroundColor: AZUL, marginTop: 0 },
  totalLinha: { flexDirection: "row", paddingVertical: 3 },
  totalRotulo: { width: 176, textAlign: "right", fontFamily: "Helvetica-Bold", fontSize: 10, paddingRight: 6 },
  totalValor: { width: 124, textAlign: "center", fontFamily: "Helvetica-Bold", fontSize: 10 },
  condicoes: { marginTop: 14, fontSize: 9.5, lineHeight: 1.35 },
});

export interface DadosPdfPedido {
  numero: string;
  dataExtenso: string; // "segunda-feira, 17 de novembro de 2026"
  linhas: LinhaCalculada[];
  pesoKg: number;
  total: number;
  condicoes: string;
}

function DocumentoPedido({ d }: { d: DadosPdfPedido }) {
  const qtd = tituloQuantidade(d.linhas);
  const cols = COLS.map((c) => (c.titulo === "QUANTIDADE" ? { ...c, titulo: qtd } : c));
  const cabecalho = (
    <View style={[st.linha, { borderTopWidth: 0.6 }]} fixed>
      {cols.map((c) => (
        <View key={c.titulo} style={[st.celula, st.th, { width: c.w }]}>
          <Text>{c.titulo}</Text>
        </View>
      ))}
    </View>
  );
  return (
    <Document title={`Pedido de compra nº ${d.numero}`} author="MT Saneamento">
      <Page size="A4" style={st.pagina}>
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <Image src={CABECALHO_PNG} style={st.cab} fixed />
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <Image src={RODAPE_PNG} style={st.rod} fixed />
        <Text style={st.data}>{d.dataExtenso}</Text>
        <Text style={st.titulo}>PEDIDO DE COMPRA Nº {d.numero}</Text>
        {cabecalho}
        {d.linhas.map((l) => {
          const vals = [String(l.item), l.codigo, l.figura, q(l.quantidade), n2(l.peso), n2(l.precoUnit), n2(l.totalKg), n2(l.totalR)];
          return (
            <View key={l.item} style={st.linha} wrap={false}>
              {cols.map((c, i) => (
                <View key={c.titulo} style={[st.celula, { width: c.w }]}>
                  <Text style={{ textAlign: c.alinhar }}>{vals[i]}</Text>
                </View>
              ))}
            </View>
          );
        })}
        <View style={st.totais} wrap={false}>
          <View style={st.totalLinha}>
            <Text style={st.totalRotulo}>PESO TOTAL(KG):</Text>
            <Text style={st.totalValor}>{n2(d.pesoKg)}</Text>
          </View>
          <View style={st.totalLinha}>
            <Text style={st.totalRotulo}>PESO TOTAL(TON):</Text>
            <Text style={st.totalValor}>{n2(d.pesoKg / 1000)}</Text>
          </View>
          <View style={st.totalLinha}>
            <Text style={st.totalRotulo}>VALOR TOTAL (R$):</Text>
            <Text style={st.totalValor}>R$ {n2(d.total)}</Text>
          </View>
        </View>
        {d.condicoes ? (
          <Text style={st.condicoes} wrap={false}>
            {d.condicoes}
          </Text>
        ) : null}
      </Page>
    </Document>
  );
}

export function gerarPdfPedido(d: DadosPdfPedido): Promise<Buffer> {
  return renderToBuffer(<DocumentoPedido d={d} />);
}
