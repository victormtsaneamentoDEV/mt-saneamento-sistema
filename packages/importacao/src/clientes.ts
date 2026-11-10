/**
 * Clientes da planilha comercial (aba BASE_CLIENTES): ID, RAZÃO SOCIAL, CNPJ, CONTATO, TELEFONE, EMAIL, LOCAL ("CUIABÁ/MT"), VENDEDOR.
 * Função pura: recebe as linhas (1ª = cabeçalho) e devolve clientes válidos + rejeitados com motivo.
 */
import { validarCnpj } from "@mt-saneamento/regras";

export interface ClienteImport {
  codigo_legado: string;
  razao_social: string;
  documento: string | null;
  contato: string | null;
  telefone: string | null;
  email: string | null;
  cidade: string | null;
  uf: string | null;
  vendedor_legado: string | null;
}

export interface ResultadoClientes {
  clientes: ClienteImport[];
  rejeitados: Array<{ id: string; motivo: string }>;
  avisos: string[];
}

const UFS = new Set("AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" "));

const texto = (v: unknown) => {
  const s = String(v ?? "").replace(/\s+/g, " ").trim();
  return s ? s : null;
};

/** CPF: dígitos verificadores. */
export function validarCpf(cpf: string): boolean {
  const d = cpf.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}

/** "CUIABÁ/MT" → { cidade: "CUIABÁ", uf: "MT" } */
export function separarLocal(local: string | null): { cidade: string | null; uf: string | null } {
  if (!local) return { cidade: null, uf: null };
  const m = /^(.*?)\s*[/-]\s*([A-Za-z]{2})$/.exec(local.trim());
  if (m && UFS.has(m[2]!.toUpperCase())) return { cidade: texto(m[1])?.toUpperCase() ?? null, uf: m[2]!.toUpperCase() };
  return { cidade: local.toUpperCase(), uf: null };
}

export function transformarClientes(linhas: unknown[][]): ResultadoClientes {
  const cab = (linhas[0] ?? []).map((c) => String(c ?? "").trim().toUpperCase());
  const col = (n: string) => cab.indexOf(n);
  const c = {
    id: col("ID"),
    razao: col("RAZÃO SOCIAL"),
    cnpj: col("CNPJ"),
    contato: col("CONTATO"),
    tel: col("TELEFONE"),
    email: col("EMAIL"),
    local: col("LOCAL"),
    vendedor: col("VENDEDOR"),
  };
  if (c.id < 0 || c.razao < 0) throw new Error("Aba de clientes sem as colunas ID e RAZÃO SOCIAL.");

  const clientes: ClienteImport[] = [];
  const rejeitados: ResultadoClientes["rejeitados"] = [];
  const avisos: string[] = [];
  const porDoc = new Map<string, string>();

  for (const l of linhas.slice(1)) {
    const id = texto(l[c.id]);
    if (!id) continue;
    const razao = texto(l[c.razao]);
    if (!razao || razao.length < 3 || /^\d+$/.test(razao)) {
      rejeitados.push({ id, motivo: `razão social inválida: "${razao ?? ""}"` });
      continue;
    }
    const bruto = texto(l[c.cnpj]);
    let documento: string | null = bruto ? bruto.replace(/\D/g, "") : null;
    if (documento) {
      const valido = documento.length === 14 ? validarCnpj(documento) : documento.length === 11 ? validarCpf(documento) : false;
      if (!valido) {
        avisos.push(`${id} ${razao}: CNPJ/CPF "${bruto}" inválido — cliente importado sem documento.`);
        documento = null;
      } else if (porDoc.has(documento)) {
        avisos.push(`${id} ${razao}: mesmo CNPJ/CPF de ${porDoc.get(documento)} — importado sem documento (conferir se é duplicado).`);
        documento = null;
      } else {
        porDoc.set(documento, `${id} ${razao}`);
      }
    }
    const email = texto(l[c.email]);
    const { cidade, uf } = separarLocal(texto(l[c.local]));
    clientes.push({
      codigo_legado: id,
      razao_social: razao.toUpperCase(),
      documento,
      contato: texto(l[c.contato]),
      telefone: texto(l[c.tel]),
      email: email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email.toLowerCase() : null,
      cidade,
      uf,
      vendedor_legado: c.vendedor >= 0 ? texto(l[c.vendedor]) : null,
    });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) avisos.push(`${id} ${razao}: e-mail "${email}" inválido — ficou em branco.`);
  }
  return { clientes, rejeitados, avisos };
}
