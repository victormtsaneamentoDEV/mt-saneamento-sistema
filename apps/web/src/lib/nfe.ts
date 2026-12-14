/**
 * Lê os dados principais do XML de uma NF-e (modelo 55) sem executar nada do arquivo: só procura as tags.
 * Victor, 14/12/2026: a Logística anexa no pedido a nota emitida no emissor de sempre.
 */
export interface DadosNfe {
  chave: string;
  numero: string;
  serie: string | null;
  emitidaEm: string | null;
  valor: number | null;
  transportadora: string | null;
  destinatarioDoc: string | null;
  destinatarioNome: string | null;
}

const desescapar = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&").trim();

function tag(xml: string, nome: string): string | null {
  const m = xml.match(new RegExp(`<(?:\\w+:)?${nome}(?:\\s[^>]*)?>([^<]*)</(?:\\w+:)?${nome}>`));
  return m ? desescapar(m[1]) : null;
}

function bloco(xml: string, nome: string): string {
  const m = xml.match(new RegExp(`<(?:\\w+:)?${nome}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${nome}>`));
  return m ? m[1] : "";
}

export function lerXmlNfe(xml: string): DadosNfe | { erro: string } {
  if (!/<(?:\w+:)?infNFe[\s>]/.test(xml)) return { erro: "Este arquivo não é o XML de uma NF-e." };
  const chave = xml.match(/<(?:\w+:)?infNFe[^>]*\sId="NFe(\d{44})"/)?.[1] ?? tag(xml, "chNFe");
  if (!chave || !/^\d{44}$/.test(chave)) return { erro: "Não achei a chave de acesso da nota no XML." };
  const ide = bloco(xml, "ide");
  const numero = tag(ide, "nNF");
  if (!numero) return { erro: "Não achei o número da nota no XML." };
  const total = bloco(xml, "ICMSTot");
  const v = Number(tag(total, "vNF"));
  const dest = bloco(xml, "dest");
  const transp = bloco(bloco(xml, "transp"), "transporta");
  return {
    chave,
    numero,
    serie: tag(ide, "serie"),
    emitidaEm: tag(ide, "dhEmi") ?? tag(ide, "dEmi"),
    valor: Number.isFinite(v) && v > 0 ? v : null,
    transportadora: tag(transp, "xNome"),
    destinatarioDoc: tag(dest, "CNPJ") ?? tag(dest, "CPF"),
    destinatarioNome: tag(dest, "xNome"),
  };
}
