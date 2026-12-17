/**
 * DANFE da nota fiscal de TESTE (Victor, 17/12/2026). Layout simplificado no formato da DANFE (A4 em pé), com a faixa
 * "SEM VALOR FISCAL" — o sistema ainda não transmite para a Sefaz. Quando entrar o certificado A1 e o serviço de emissão,
 * a DANFE oficial vem do serviço.
 */
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { EMPRESA } from "../proposta/dados";
import { LOGO_PNG } from "../proposta/logo";
import type { Database } from "../supabase/tipos-banco";

Font.registerHyphenationCallback((p) => [p]);

type Nota = Database["public"]["Tables"]["notas_fiscais"]["Row"];
type Item = Database["public"]["Tables"]["notas_fiscais_itens"]["Row"];

const m = (n: number) => Number(n).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const m4 = (n: number) => Number(n).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const p = (n: number) => (Number(n) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const doc = (d: string | null) => {
  const x = (d ?? "").replace(/\D/g, "");
  if (x.length === 14) return x.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
  if (x.length === 11) return x.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
  return d ?? "";
};
const dt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba" }) : "");

const s = StyleSheet.create({
  page: { padding: 22, fontSize: 7, fontFamily: "Helvetica", color: "#000" },
  box: { borderWidth: 0.7, borderColor: "#000" },
  row: { flexDirection: "row" },
  cell: { borderRightWidth: 0.7, borderColor: "#000", padding: 2 },
  lbl: { fontSize: 5.5, color: "#333" },
  val: { fontSize: 7.5, fontFamily: "Helvetica-Bold" },
  titulo: { fontSize: 6.5, fontFamily: "Helvetica-Bold", marginTop: 5, marginBottom: 1 },
  faixa: { backgroundColor: "#b00020", color: "#fff", textAlign: "center", padding: 4, fontSize: 10, fontFamily: "Helvetica-Bold", marginBottom: 5 },
  marca: { position: "absolute", top: 380, left: 40, fontSize: 64, color: "#b00020", opacity: 0.12, transform: "rotate(-35deg)", fontFamily: "Helvetica-Bold" },
});

function C({ l, v, w, ultimo }: { l: string; v: string; w: number | string; ultimo?: boolean }) {
  return (
    <View style={[s.cell, { width: w } as never, ultimo ? { borderRightWidth: 0 } : {}]}>
      <Text style={s.lbl}>{l}</Text>
      <Text style={s.val}>{v || " "}</Text>
    </View>
  );
}

const COLS: Array<{ t: string; w: number; a?: "right" | "center" }> = [
  { t: "CÓD.", w: 42 },
  { t: "DESCRIÇÃO DO PRODUTO", w: 150 },
  { t: "NCM", w: 36, a: "center" },
  { t: "CST", w: 18, a: "center" },
  { t: "CFOP", w: 22, a: "center" },
  { t: "UN", w: 16, a: "center" },
  { t: "QTD", w: 30, a: "right" },
  { t: "V. UNIT.", w: 40, a: "right" },
  { t: "V. TOTAL", w: 42, a: "right" },
  { t: "BC ICMS", w: 38, a: "right" },
  { t: "V. ICMS", w: 32, a: "right" },
  { t: "V. IPI", w: 32, a: "right" },
  { t: "%ICMS", w: 22, a: "right" },
  { t: "%IPI", w: 21, a: "right" },
];

export function Danfe({ n, itens }: { n: Nota; itens: Item[] }) {
  const dentro = (n.cliente_uf ?? "MT") === "MT";
  return (
    <Document title={`NF teste ${n.numero ?? "rascunho"}`}>
      <Page size="A4" style={s.page}>
        <Text style={s.marca} fixed>
          SEM VALOR FISCAL
        </Text>
        <Text style={s.faixa} fixed>
          {n.status === "RASCUNHO" ? "PRÉVIA — " : ""}NOTA DE TESTE — SEM VALOR FISCAL — NÃO ENVIADA À SEFAZ
          {n.status === "CANCELADA" ? " — CANCELADA" : ""}
        </Text>

        <View style={[s.box, s.row]}>
          <View style={[s.cell, { width: 250, flexDirection: "row", alignItems: "center", gap: 6 }]}>
            <Image src={LOGO_PNG} style={{ width: 60 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold" }}>{EMPRESA.razao}</Text>
              <Text>{EMPRESA.endereco}</Text>
              <Text>
                {EMPRESA.bairro} · {EMPRESA.cidade} · CEP {EMPRESA.cep}
              </Text>
              <Text>Fone {EMPRESA.telefone}</Text>
            </View>
          </View>
          <View style={[s.cell, { width: 100, alignItems: "center" }]}>
            <Text style={{ fontSize: 11, fontFamily: "Helvetica-Bold" }}>DANFE</Text>
            <Text style={{ fontSize: 5.5, textAlign: "center" }}>Documento Auxiliar da Nota Fiscal Eletrônica</Text>
            <Text style={{ marginTop: 3 }}>1 - SAÍDA</Text>
            <Text style={{ marginTop: 3, fontFamily: "Helvetica-Bold" }}>Nº {n.numero ?? "—"}</Text>
            <Text style={{ fontFamily: "Helvetica-Bold" }}>SÉRIE {n.serie}</Text>
          </View>
          <View style={[s.cell, { flex: 1, borderRightWidth: 0, justifyContent: "center" }]}>
            <Text style={s.lbl}>CHAVE DE ACESSO</Text>
            <Text style={s.val}>(nota de teste — sem chave)</Text>
            <Text style={[s.lbl, { marginTop: 4 }]}>PROTOCOLO DE AUTORIZAÇÃO</Text>
            <Text style={s.val}>—</Text>
          </View>
        </View>
        <View style={[s.box, s.row, { borderTopWidth: 0 }]}>
          <C l="NATUREZA DA OPERAÇÃO" v={n.natureza} w={250} />
          <C l="INSCRIÇÃO ESTADUAL" v={EMPRESA.ie} w={120} />
          <C l="CNPJ" v={EMPRESA.cnpj} w={120} ultimo />
        </View>

        <Text style={s.titulo}>DESTINATÁRIO / REMETENTE</Text>
        <View style={[s.box, s.row]}>
          <C l="NOME / RAZÃO SOCIAL" v={n.cliente_nome ?? ""} w={300} />
          <C l="CNPJ / CPF" v={doc(n.cliente_documento)} w={110} />
          <C l="DATA DA EMISSÃO" v={dt(n.emitida_em)} w={141} ultimo />
        </View>
        <View style={[s.box, s.row, { borderTopWidth: 0 }]}>
          <C l="ENDEREÇO" v={n.cliente_endereco ?? ""} w={230} />
          <C l="BAIRRO" v={n.cliente_bairro ?? ""} w={110} />
          <C l="CEP" v={n.cliente_cep ?? ""} w={70} />
          <C l="DATA DA SAÍDA" v={dt(n.emitida_em)} w={141} ultimo />
        </View>
        <View style={[s.box, s.row, { borderTopWidth: 0 }]}>
          <C l="MUNICÍPIO" v={n.cliente_cidade ?? ""} w={230} />
          <C l="UF" v={n.cliente_uf ?? ""} w={40} />
          <C l="INSCRIÇÃO ESTADUAL" v={n.cliente_ie ?? ""} w={140} />
          <C l="CONTRIBUINTE ICMS" v={n.contribuinte ? "SIM" : "NÃO"} w={141} ultimo />
        </View>

        <Text style={s.titulo}>FATURA / CONDIÇÃO DE PAGAMENTO</Text>
        <View style={[s.box, s.row]}>
          <C l="CONDIÇÃO" v={n.condicao_pagamento ?? ""} w="100%" ultimo />
        </View>

        <Text style={s.titulo}>CÁLCULO DO IMPOSTO</Text>
        <View style={[s.box, s.row]}>
          <C l="BASE DE CÁLC. DO ICMS" v={m(n.base_icms)} w={95} />
          <C l="VALOR DO ICMS" v={m(n.valor_icms)} w={80} />
          <C l="VALOR DO PIS" v={m(n.valor_pis)} w={70} />
          <C l="VALOR DA COFINS" v={m(n.valor_cofins)} w={80} />
          <C l="VALOR TOTAL DOS PRODUTOS" v={m(n.valor_produtos)} w={110} />
          <C l="VALOR DO IPI" v={m(n.valor_ipi)} w={60} />
          <C l="VALOR TOTAL DA NOTA" v={m(n.valor_total)} w={56} ultimo />
        </View>

        <Text style={s.titulo}>DADOS DOS PRODUTOS / SERVIÇOS</Text>
        <View style={s.box}>
          <View style={[s.row, { backgroundColor: "#e6e6e6", borderBottomWidth: 0.7 }]} fixed>
            {COLS.map((c, i) => (
              <Text key={c.t} style={{ width: c.w, padding: 2, fontSize: 5.5, fontFamily: "Helvetica-Bold", textAlign: c.a ?? "left", borderRightWidth: i < COLS.length - 1 ? 0.5 : 0 }}>
                {c.t}
              </Text>
            ))}
          </View>
          {itens.map((i) => {
            const v = [
              i.codigo ?? "",
              i.descricao,
              i.ncm ?? "",
              "020",
              i.cfop,
              i.unidade,
              m4(i.quantidade),
              m4(i.valor_unitario),
              m(i.valor_produtos),
              m(i.base_icms),
              m(i.valor_icms),
              m(i.valor_ipi),
              p(i.aliquota_icms),
              p(i.aliquota_ipi),
            ];
            return (
              <View key={i.id} style={[s.row, { borderBottomWidth: 0.4, borderColor: "#999" }]} wrap={false}>
                {COLS.map((c, k) => (
                  <Text key={c.t} style={{ width: c.w, padding: 2, fontSize: 6.3, textAlign: c.a ?? "left", borderRightWidth: k < COLS.length - 1 ? 0.5 : 0 }}>
                    {v[k]}
                  </Text>
                ))}
              </View>
            );
          })}
        </View>

        <Text style={s.titulo}>DADOS ADICIONAIS</Text>
        <View style={[s.box, { padding: 3, minHeight: 50 }]}>
          <Text style={s.lbl}>INFORMAÇÕES COMPLEMENTARES</Text>
          <Text>{n.informacoes ?? ""}</Text>
          <Text style={{ marginTop: 2 }}>
            ICMS com base de cálculo reduzida ({dentro ? "17% com redução de 85%" : "12% com redução de 70%"}). PIS 0,65% e COFINS 3% (regime
            cumulativo).
          </Text>
          {n.status === "CANCELADA" ? <Text style={{ marginTop: 2, color: "#b00020" }}>NOTA CANCELADA: {n.motivo_cancelamento}</Text> : null}
          <Text style={{ marginTop: 2, fontFamily: "Helvetica-Bold", color: "#b00020" }}>DOCUMENTO DE TESTE, SEM VALOR FISCAL.</Text>
        </View>
        <Text style={{ position: "absolute", bottom: 10, right: 22, fontSize: 6 }} render={({ pageNumber, totalPages }) => `Folha ${pageNumber}/${totalPages}`} fixed />
      </Page>
    </Document>
  );
}

export async function gerarDanfe(n: Nota, itens: Item[]): Promise<Buffer> {
  return renderToBuffer(<Danfe n={n} itens={itens} />);
}
