/**
 * PDF da proposta (A4 paisagem), gerado no servidor.
 * - MT_COMPLETO: reproduz o modelo enviado à Brasil Infra (sem IPI / IPI / com IPI, dados completos do cliente).
 * - MT_SIMPLES: reproduz a aba PROPOSTA da planilha do Marco.
 * Nenhuma coluna interna (custo, margem) sai no PDF.
 */
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { calcularLinhas, dataCurta, EMPRESA, fmt, type DadosProposta, type LinhaCalculada } from "./dados";
import { LOGO_PNG } from "./logo";

// Sem hifenização automática (e-mails e códigos não podem ser quebrados com "-").
Font.registerHyphenationCallback((palavra) => [palavra]);

const CINZA = "#7f7f7f";
const ESCURO = "#3a3a3a";
const BORDA = "#000000";

const s = StyleSheet.create({
  pagina: { paddingTop: 22, paddingBottom: 26, paddingHorizontal: 30, fontSize: 6.6, fontFamily: "Helvetica", color: "#000" },
  logo: { width: 150, alignSelf: "center", marginBottom: 6 },
  b: { fontFamily: "Helvetica-Bold" },
  linhaTopo: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", marginBottom: 4 },
  caixa: { borderWidth: 0.8, borderColor: BORDA, paddingHorizontal: 8, paddingVertical: 2, minWidth: 48, textAlign: "center", fontSize: 7.5 },
  rotuloTopo: { fontFamily: "Helvetica-Bold", fontSize: 7.5, marginHorizontal: 6 },
  bloco: { flexDirection: "row", paddingVertical: 2 },
  col: { flex: 1 },
  campo: { flexDirection: "row", marginBottom: 2.2 },
  rotulo: { fontFamily: "Helvetica-Bold", width: 62, textAlign: "right", marginRight: 3 },
  separador: { borderBottomWidth: 0.6, borderBottomColor: BORDA, marginVertical: 3 },
  tabela: { marginTop: 3, borderLeftWidth: 0.6, borderTopWidth: 0.6, borderColor: BORDA },
  cab: { flexDirection: "row", backgroundColor: CINZA },
  cabCel: { color: "#fff", fontFamily: "Helvetica-Bold", textAlign: "center", paddingVertical: 3, paddingHorizontal: 1.5, borderRightWidth: 0.6, borderBottomWidth: 0.6, borderColor: BORDA, justifyContent: "center" },
  linha: { flexDirection: "row", minHeight: 13 },
  cel: { paddingVertical: 2.4, paddingHorizontal: 2.5, borderRightWidth: 0.6, borderBottomWidth: 0.6, borderColor: BORDA, justifyContent: "center" },
  totalLinha: { flexDirection: "row", justifyContent: "flex-end", marginTop: 0 },
  totalRotulo: { backgroundColor: ESCURO, color: "#fff", fontFamily: "Helvetica-Bold", paddingVertical: 4, paddingHorizontal: 6, textAlign: "center", borderWidth: 0.6, borderColor: BORDA },
  totalValor: { fontFamily: "Helvetica-Bold", fontSize: 7.5, paddingVertical: 4, paddingHorizontal: 6, textAlign: "center", borderWidth: 0.6, borderColor: BORDA },
  obsTitulo: { fontFamily: "Helvetica-Bold", marginTop: 12, marginBottom: 6, fontSize: 7 },
  obs: { marginBottom: 3.5 },
});

const LOGO = LOGO_PNG;

function Campo({ rotulo, valor, largura = 62 }: { rotulo: string; valor: string; largura?: number }) {
  return (
    <View style={s.campo}>
      <Text style={[s.rotulo, { width: largura }]}>{rotulo}</Text>
      <Text style={{ flex: 1 }}>{valor}</Text>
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
      <Text style={s.obsTitulo}>OBSERVAÇÕES:</Text>
      {linhas.map(([r, v], i) => (
        <Text key={r} style={[s.obs, i === 2 ? { marginTop: 3 } : {}]}>
          <Text style={s.b}>{r}</Text>
          {v}
        </Text>
      ))}
    </View>
  );
}

/* ----------------------------------- MT_COMPLETO (modelo Brasil Infra) ----------------------------------- */
/*
 * Medidas tiradas do PDF original (pt, A4 paisagem 842 × 595):
 * tabela de x=127 a x=718; linhas de 14,9 pt; rótulos alinhados à direita em x=171 / 428 / 615;
 * logo ~200 pt centralizado; "PROPOSTA Nº" em y≈96; dados do oferente a cada 12,7 pt; cliente a cada 14,3 pt.
 */
const C = StyleSheet.create({
  pagina: { paddingTop: 38, paddingBottom: 30, paddingLeft: 127, paddingRight: 124, fontFamily: "Helvetica", fontSize: 6.3, color: "#000" },
  logo: { width: 200, alignSelf: "center", marginBottom: 6 },
  topo: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", height: 16, marginBottom: 2 },
  topoRotulo: { fontFamily: "Helvetica-Bold", fontSize: 8, marginRight: 18 },
  topoCaixa: { borderWidth: 1, borderColor: BORDA, height: 15, justifyContent: "center", alignItems: "center" },
  topoTexto: { fontFamily: "Helvetica-Bold", fontSize: 8 },
  linhaCampos: { flexDirection: "row" },
  rotulo: { fontFamily: "Helvetica-Bold", fontSize: 6.5, textAlign: "right", paddingRight: 3 },
  valor: { fontSize: 6.3 },
  cab: { flexDirection: "row", backgroundColor: CINZA, borderTopWidth: 0.7, borderLeftWidth: 0.7, borderColor: BORDA },
  cabCel: { color: "#fff", fontFamily: "Helvetica-Bold", fontSize: 6.5, textAlign: "center", borderRightWidth: 0.7, borderBottomWidth: 0.7, borderColor: BORDA, height: 26, paddingTop: 3, paddingHorizontal: 1 },
  linha: { flexDirection: "row", borderLeftWidth: 0.7, borderColor: BORDA },
  cel: { borderRightWidth: 0.7, borderBottomWidth: 0.7, borderColor: BORDA, minHeight: 14.9, paddingHorizontal: 2.5, paddingTop: 4.2, paddingBottom: 2 },
});

/** Larguras das colunas em pt (somam 591 = 718 − 127). */
const COLS_COMPLETO: Array<{ titulo: string; w: number; alinhar: "left" | "center" | "right"; negrito?: boolean; fonte?: number }> = [
  { titulo: "ITEM", w: 45, alinhar: "center" },
  { titulo: "DESCRIÇÃO", w: 180, alinhar: "left", fonte: 7 },
  { titulo: "MAT.", w: 33, alinhar: "center", negrito: true },
  { titulo: "APLIC.", w: 41, alinhar: "center" },
  { titulo: "QTD.", w: 33, alinhar: "center" },
  { titulo: "UN.", w: 23, alinhar: "center" },
  { titulo: "VALOR UNIT.\nSEM IPI", w: 46, alinhar: "right" },
  { titulo: "IPI UNIT.\n(R$)", w: 48, alinhar: "right" },
  { titulo: "VALOR\nUNIT.\nCOM IPI", w: 37, alinhar: "right" },
  { titulo: "TOTAL ITEM", w: 64, alinhar: "right", negrito: true, fonte: 6.8 },
  { titulo: "ENTREGA\n(DIAS)", w: 41, alinhar: "center" },
];

function celulasCompleto(l: LinhaCalculada): string[] {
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
    l.prazoEntregaDias === null ? "" : String(l.prazoEntregaDias),
  ];
}

/** Uma linha de 3 campos (rótulo alinhado à direita + valor) nas posições do modelo. */
function TresCampos({ campos, altura }: { campos: Array<[string, string] | null>; altura: number }) {
  // Larguras: [rótulo, valor] de cada coluna, a partir de x=127 → rótulos terminam em 171 / 428 / 615.
  // A 3ª coluna tem rótulo longo ("CONSUMO/REVENDA:") que avança para a esquerda, e valor que pode passar
  // um pouco da margem (e-mail do vendedor), como no modelo do Excel.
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
            <Text style={[C.valor, { width: wv }]}>{c ? c[1] : ""}</Text>
          </View>
        );
      })}
    </View>
  );
}

function ModeloCompleto({ d }: { d: DadosProposta }) {
  const { linhas, total } = calcularLinhas(d.itens);
  const numero = `${fmt.numero(d.numero)}${d.versao > 1 ? `-R${d.versao - 1}` : ""}`;
  return (
    <Page size="A4" orientation="landscape" style={C.pagina}>
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <Image src={LOGO} style={C.logo} />
      <View style={C.topo}>
        <Text style={C.topoRotulo}>PROPOSTA Nº:</Text>
        <View style={[C.topoCaixa, { width: 40, marginRight: 30 }]}>
          <Text style={C.topoTexto}>{numero}</Text>
        </View>
        <Text style={[C.topoRotulo, { marginRight: 5 }]}>DATA:</Text>
        <View style={[C.topoCaixa, { width: 42 }]}>
          <Text style={C.topoTexto}>{dataCurta(d.emitidoEm)}</Text>
        </View>
      </View>

      <TresCampos altura={12.7} campos={[["OFERENTE:", EMPRESA.razao], ["CIDADE:", EMPRESA.cidade], ["VENDEDOR:", d.vendedor.nome]]} />
      <TresCampos altura={12.7} campos={[["ENDEREÇO:", EMPRESA.endereco], ["BAIRRO:", EMPRESA.bairro], ["CELULAR:", d.vendedor.celular]]} />
      <TresCampos altura={12.7} campos={[["CEP:", EMPRESA.cep], ["TELEFONE:", EMPRESA.telefone], ["E-MAIL:", d.vendedor.email]]} />
      <TresCampos altura={12.7} campos={[["CNPJ:", EMPRESA.cnpj], ["INSCR. EST.:", EMPRESA.ie], ["CONSUMO/REVENDA:", d.finalidade]]} />
      <TresCampos altura={14} campos={[["E-MAIL:", EMPRESA.email], null, null]} />

      <TresCampos altura={14.3} campos={[["CLIENTE:", d.cliente.nome], ["CNPJ / CPF:", d.cliente.documento], ["I.E. / RG:", d.cliente.ie]]} />
      <TresCampos altura={14.3} campos={[["ENTREGA:", d.cliente.entregaLocal], ["ENDEREÇO:", d.cliente.endereco], ["CIDADE:", d.cliente.cidade]]} />
      <TresCampos altura={14.3} campos={[["TELEFONE:", d.cliente.telefone], ["CELULAR:", d.cliente.celular], ["ESTADO:", d.cliente.uf]]} />
      <TresCampos altura={13} campos={[["CONTATO:", d.cliente.contato], ["E-MAIL:", d.cliente.email], null]} />

      <View style={C.cab} fixed>
        {COLS_COMPLETO.map((c) => (
          <Text key={c.titulo} style={[C.cabCel, { width: c.w }, c.titulo === "DESCRIÇÃO" || c.titulo === "ITEM" || c.titulo === "TOTAL ITEM" || c.titulo === "MAT." || c.titulo === "APLIC." || c.titulo === "QTD." || c.titulo === "UN." ? { paddingTop: 9.5 } : c.titulo.split("\n").length === 2 ? { paddingTop: 6 } : {}]}>
            {c.titulo}
          </Text>
        ))}
      </View>
      {linhas.map((l) => (
        <View key={l.item} style={C.linha} wrap={false}>
          {celulasCompleto(l).map((v, i) => {
            const c = COLS_COMPLETO[i]!;
            return (
              <Text key={c.titulo} style={[C.cel, { width: c.w, textAlign: c.alinhar }, c.negrito ? s.b : {}, c.fonte ? { fontSize: c.fonte, paddingTop: 3.6 } : {}]}>
                {v}
              </Text>
            );
          })}
        </View>
      ))}
      <View style={{ flexDirection: "row", marginTop: 2 }} wrap={false}>
        <View style={{ width: 45 + 180 + 33 + 41 + 33 + 23 + 46 }} />
        <Text style={[s.totalRotulo, { width: 48 + 37, fontSize: 6.5 }]}>VALOR TOTAL=</Text>
        <Text style={[s.totalValor, { width: 64, fontSize: 7 }]}>{fmt.moeda(total)}</Text>
      </View>
      <Observacoes d={d} />
    </Page>
  );
}

/* ----------------------------------- MT_SIMPLES (aba PROPOSTA do Marco) ----------------------------------- */

const COLS_SIMPLES: Array<{ titulo: string; w: number; alinhar: "left" | "center" | "right" }> = [
  { titulo: "ITEM", w: 4.5, alinhar: "center" },
  { titulo: "UN", w: 4, alinhar: "center" },
  { titulo: "QTDE", w: 5, alinhar: "center" },
  { titulo: "APLICAÇÃO", w: 7.5, alinhar: "center" },
  { titulo: "MATERIAL", w: 7, alinhar: "center" },
  { titulo: "DESCRIÇÃO", w: 27, alinhar: "left" },
  { titulo: "PREÇO UNIT", w: 8, alinhar: "right" },
  { titulo: "IPI", w: 7, alinhar: "right" },
  { titulo: "P. UNIT + IPI", w: 8, alinhar: "right" },
  { titulo: "SUB-TOTAL", w: 9, alinhar: "right" },
  { titulo: "PRAZO ENTREGA (DIAS)", w: 8, alinhar: "center" },
];

function ModeloSimples({ d }: { d: DadosProposta }) {
  const { linhas, total } = calcularLinhas(d.itens);
  const larguraTotal = COLS_SIMPLES.reduce((a, c) => a + c.w, 0);
  const pct = (w: number) => `${(w / larguraTotal) * 100}%`;
  return (
    <Page size="A4" orientation="landscape" style={s.pagina}>
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <Image src={LOGO} style={{ width: 130 }} />
        <View style={{ flex: 1, alignItems: "flex-end" }}>
          <Text style={s.b}>{EMPRESA.razao}.</Text>
          <Text>
            {EMPRESA.endereco.toUpperCase()}, {EMPRESA.bairro.toUpperCase()}, {EMPRESA.cidade.replace(" / ", "/").toUpperCase()}
          </Text>
          <Text>FONE/WHATS {EMPRESA.telefone}</Text>
          <Text>CEL/WHATS {d.vendedor.celular}</Text>
        </View>
      </View>
      <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 11, textAlign: "center", marginVertical: 6 }}>PROPOSTA COMERCIAL</Text>
      <View style={s.bloco}>
        <View style={{ flex: 2 }}>
          <Campo rotulo="Contato" valor={d.cliente.contato} />
          <Campo rotulo="Razão Social" valor={d.cliente.nome} />
          <Campo rotulo="CNPJ" valor={d.cliente.documento} />
          <Campo rotulo="Telefone" valor={d.cliente.telefone} />
          <Campo rotulo="Obra" valor={[d.cliente.entregaLocal, d.cliente.cidade && `${d.cliente.cidade}${d.cliente.uf ? `/${d.cliente.uf}` : ""}`].filter(Boolean).join(" — ")} />
          <Campo rotulo="Celular" valor={d.cliente.celular} />
          <Campo rotulo="E-Mail" valor={d.cliente.email} />
        </View>
        <View style={{ flex: 1 }}>
          <Campo rotulo="Proposta N.º" valor={`${fmt.numero(d.numero)}${d.versao > 1 ? `-R${d.versao - 1}` : ""}`} largura={70} />
          <Campo rotulo="Emissão" valor={dataCurta(d.emitidoEm)} largura={70} />
          <Campo rotulo="Vendedor" valor={d.vendedor.nome.toUpperCase()} largura={70} />
          <Campo rotulo="Celular" valor={d.vendedor.celular} largura={70} />
          <Campo rotulo="E-mail" valor={d.vendedor.email} largura={70} />
        </View>
      </View>
      <View style={s.tabela}>
        <View style={s.cab} fixed>
          {COLS_SIMPLES.map((c) => (
            <Text key={c.titulo} style={[s.cabCel, { width: pct(c.w) }]}>
              {c.titulo}
            </Text>
          ))}
        </View>
        {linhas.map((l) => {
          const v = [
            String(l.item),
            l.unidade,
            fmt.qtd(l.quantidade),
            l.aplicacao,
            l.material,
            l.descricao,
            fmt.decimal(l.precoSemIpi),
            fmt.ipi(l.ipiUnitario),
            fmt.decimal(l.precoComIpi),
            fmt.decimal(l.total),
            l.prazoEntregaDias === null ? "" : String(l.prazoEntregaDias),
          ];
          return (
            <View key={l.item} style={s.linha} wrap={false}>
              {v.map((x, i) => (
                <Text key={COLS_SIMPLES[i]!.titulo} style={[s.cel, { width: pct(COLS_SIMPLES[i]!.w), textAlign: COLS_SIMPLES[i]!.alinhar }, i === 9 ? s.b : {}]}>
                  {x}
                </Text>
              ))}
            </View>
          );
        })}
      </View>
      <View style={s.totalLinha} wrap={false}>
        <Text style={[s.totalRotulo, { width: pct(12) }]}>TOTAL =</Text>
        <Text style={[s.totalValor, { width: pct(10) }]}>{fmt.moeda(total)}</Text>
        <View style={{ width: pct(8) }} />
      </View>
      <Observacoes d={d} />
    </Page>
  );
}

export function DocumentoProposta({ d }: { d: DadosProposta }) {
  return (
    <Document title={`PROPOSTA ${fmt.numero(d.numero)}`} author="MT Saneamento" creator="Sistema MT Saneamento" language="pt-BR">
      {d.modelo === "MT_SIMPLES" ? <ModeloSimples d={d} /> : <ModeloCompleto d={d} />}
    </Document>
  );
}

export function gerarPdfProposta(d: DadosProposta): Promise<Buffer> {
  return renderToBuffer(<DocumentoProposta d={d} />);
}
