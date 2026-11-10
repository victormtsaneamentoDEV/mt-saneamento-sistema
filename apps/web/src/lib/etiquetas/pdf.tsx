/**
 * Etiquetas de prateleira: A4 retrato, 3 × 8 = 24 por folha (70 × 37 mm, padrão de folha adesiva A4;
 * também dá para imprimir em papel comum e recortar). Cada uma traz descrição, código e o código de barras
 * Code 128 do CÓDIGO do produto — o leitor (ou a câmera) cai direto na ficha/lançamento.
 */
import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { code128 } from "@mt-saneamento/regras";

Font.registerHyphenationCallback((p) => [p]);

const MM = 72 / 25.4;
const L = 70 * MM;
const A = 37 * MM;
const COLUNAS = 3;
const LINHAS = 8;
const POR_FOLHA = COLUNAS * LINHAS;
const MARGEM_TOPO = (842 - LINHAS * A) / 2;
const MARGEM_LADO = (595.28 - COLUNAS * L) / 2;

const S = StyleSheet.create({
  pagina: { paddingTop: MARGEM_TOPO, paddingLeft: MARGEM_LADO, flexDirection: "row", flexWrap: "wrap", fontFamily: "Helvetica" },
  etiqueta: { width: L, height: A, paddingHorizontal: 9, paddingTop: 6, paddingBottom: 4, justifyContent: "space-between" },
  descricao: { fontFamily: "Helvetica-Bold", fontSize: 8.4, lineHeight: 1.15, maxHeight: 29, overflow: "hidden" },
  barras: { flexDirection: "row", height: 30, alignSelf: "center" },
  codigo: { fontSize: 9, textAlign: "center", letterSpacing: 0.5 },
  rodape: { flexDirection: "row", justifyContent: "space-between", fontSize: 6.5, color: "#444" },
});

export interface Etiqueta {
  codigo: string;
  descricao: string;
  unidade: string;
  marca?: string;
}

function Barras({ codigo }: { codigo: string }) {
  const larguras = code128(codigo);
  const modulos = larguras.reduce((a, x) => a + x, 0);
  // Largura do módulo: o que couber em 170 pt, entre 0,7 e 1,4 pt (legível para câmera e leitor).
  const m = Math.max(0.7, Math.min(1.4, (L - 30) / (modulos + 20)));
  return (
    <View style={[S.barras, { paddingHorizontal: 10 * m }]}>
      {larguras.map((w, i) => (
        <View key={i} style={{ width: w * m, height: 30, backgroundColor: i % 2 === 0 ? "#000" : "#fff" }} />
      ))}
    </View>
  );
}

function Folha({ etiquetas }: { etiquetas: Array<Etiqueta | null> }) {
  return (
    <Page size="A4" style={S.pagina}>
      {etiquetas.map((e, i) => (
        <View key={i} style={S.etiqueta}>
          {e ? (
            <>
              <Text style={S.descricao}>{e.descricao}</Text>
              <Barras codigo={e.codigo} />
              <View>
                <Text style={S.codigo}>{e.codigo}</Text>
                <View style={S.rodape}>
                  <Text>MT Saneamento</Text>
                  <Text>
                    {e.unidade}
                    {e.marca ? ` · ${e.marca}` : ""}
                  </Text>
                </View>
              </View>
            </>
          ) : null}
        </View>
      ))}
    </Page>
  );
}

/** `pular`: quantas etiquetas da 1ª folha já foram usadas (para aproveitar folha começada). */
export async function gerarPdfEtiquetas(lista: Etiqueta[], pular = 0): Promise<Buffer> {
  const todas: Array<Etiqueta | null> = [...Array<null>(Math.max(0, Math.min(pular, POR_FOLHA - 1))).fill(null), ...lista];
  const folhas: Array<Array<Etiqueta | null>> = [];
  for (let i = 0; i < todas.length; i += POR_FOLHA) folhas.push(todas.slice(i, i + POR_FOLHA));
  return renderToBuffer(
    <Document title="Etiquetas MT Saneamento" creator="Sistema MT Saneamento">
      {folhas.map((f, i) => (
        <Folha key={i} etiquetas={f} />
      ))}
    </Document>,
  );
}

export const ETIQUETAS_POR_FOLHA = POR_FOLHA;
