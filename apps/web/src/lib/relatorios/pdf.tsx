/** PDF dos relatórios: A4 paisagem, cabeçalho da tabela repetido em cada página, subtotais por grupo e total geral. */
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { LOGO_PNG } from "../proposta/logo";
import { dataHoraCuiaba, formatarValor, type Coluna, type Linha, type Relatorio } from "./modelo";

Font.registerHyphenationCallback((palavra) => [palavra]);

const ESCURO = "#3b3737";
const CINZA = "#f1f1f1";
const LINHA = "#c9c9c9";
const LARGURA = 842 - 2 * 24;

const S = StyleSheet.create({
  pagina: { paddingTop: 22, paddingBottom: 30, paddingHorizontal: 24, fontFamily: "Helvetica", fontSize: 7.6, color: "#111" },
  topo: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  logo: { width: 92, marginRight: 12 },
  titulo: { fontFamily: "Helvetica-Bold", fontSize: 13 },
  filtros: { fontSize: 7.6, color: "#555", marginTop: 2 },
  cab: { flexDirection: "row", backgroundColor: ESCURO },
  cabCel: { color: "#fff", fontFamily: "Helvetica-Bold", fontSize: 7.2, paddingVertical: 4, paddingHorizontal: 3 },
  linha: { flexDirection: "row", borderBottomWidth: 0.5, borderColor: LINHA },
  cel: { paddingVertical: 2.6, paddingHorizontal: 3 },
  grupo: { fontFamily: "Helvetica-Bold", fontSize: 8, backgroundColor: CINZA, paddingVertical: 3, paddingHorizontal: 3, marginTop: 4 },
  subtotal: { flexDirection: "row", fontFamily: "Helvetica-Bold", borderBottomWidth: 0.8, borderColor: "#888" },
  total: { flexDirection: "row", fontFamily: "Helvetica-Bold", backgroundColor: ESCURO, color: "#fff", marginTop: 6 },
  notas: { marginTop: 10, fontSize: 7, color: "#555" },
  rodape: { position: "absolute", bottom: 12, left: 24, right: 24, flexDirection: "row", justifyContent: "space-between", fontSize: 7, color: "#777" },
});

const alinhar = (c: Coluna) => (c.tipo === "texto" ? "left" : c.tipo === "data" ? "center" : "right") as "left" | "right" | "center";

function larguras(colunas: Coluna[]): number[] {
  const soma = colunas.reduce((a, c) => a + c.peso, 0);
  return colunas.map((c) => (c.peso / soma) * LARGURA);
}

function LinhaTabela({ colunas, ws, linha, estilo, rotulo }: { colunas: Coluna[]; ws: number[]; linha: Linha; estilo: (typeof S)[keyof typeof S]; rotulo?: string }) {
  // Linha de subtotal/total: o rótulo ocupa as colunas de texto antes da primeira coluna somada.
  const k = rotulo ? Math.max(1, colunas.findIndex((c) => c.somar)) : 0;
  const larguraRotulo = ws.slice(0, k).reduce((a, x) => a + x, 0);
  return (
    <View style={estilo} wrap={false}>
      {rotulo ? <Text style={[S.cel, { width: larguraRotulo }]}>{rotulo}</Text> : null}
      {colunas.slice(k).map((c, j) => (
        <Text key={c.chave} style={[S.cel, { width: ws[k + j], textAlign: alinhar(c) }]}>
          {formatarValor(linha[c.chave] ?? null, c.tipo)}
        </Text>
      ))}
    </View>
  );
}

function DocumentoRelatorio({ r }: { r: Relatorio }) {
  const ws = larguras(r.colunas);
  return (
    <Document title={r.titulo} author="MT Saneamento" creator="Sistema MT Saneamento">
      <Page size="A4" orientation="landscape" style={S.pagina}>
        <View style={S.topo}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- Image do react-pdf não tem alt */}
          <Image src={LOGO_PNG} style={S.logo} />
          <View style={{ flex: 1 }}>
            <Text style={S.titulo}>{r.titulo}</Text>
            {r.filtros.length ? <Text style={S.filtros}>{r.filtros.join(" · ")}</Text> : null}
          </View>
        </View>

        <View style={S.cab} fixed>
          {r.colunas.map((c, i) => (
            <Text key={c.chave} style={[S.cabCel, { width: ws[i], textAlign: alinhar(c) }]}>
              {c.rotulo}
            </Text>
          ))}
        </View>

        {r.grupos.map((g, gi) => (
          <View key={gi}>
            {g.titulo ? (
              <Text style={S.grupo} minPresenceAhead={30}>
                {g.titulo}
              </Text>
            ) : null}
            {g.linhas.map((l, li) => (
              <LinhaTabela key={li} colunas={r.colunas} ws={ws} linha={l} estilo={S.linha} />
            ))}
            {g.subtotal && g.titulo ? <LinhaTabela colunas={r.colunas} ws={ws} linha={g.subtotal} estilo={S.subtotal} rotulo={`Subtotal ${g.titulo}`} /> : null}
          </View>
        ))}
        {r.grupos.every((g) => g.linhas.length === 0) ? <Text style={{ marginTop: 12 }}>Nenhum registro com esses filtros.</Text> : null}

        {r.total ? <LinhaTabela colunas={r.colunas} ws={ws} linha={r.total} estilo={S.total} rotulo="TOTAL GERAL" /> : null}

        {r.notas?.length ? (
          <View style={S.notas}>
            {r.notas.map((n, i) => (
              <Text key={i}>{n}</Text>
            ))}
          </View>
        ) : null}

        <View style={S.rodape} fixed>
          <Text>
            MT Saneamento · gerado em {dataHoraCuiaba(r.geradoEm)} por {r.geradoPor}
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export async function gerarPdfRelatorio(r: Relatorio): Promise<Buffer> {
  return renderToBuffer(<DocumentoRelatorio r={r} />);
}
