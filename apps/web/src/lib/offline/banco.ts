/**
 * Armazenamento no aparelho (IndexedDB) para trabalhar sem internet:
 *   - "catalogo": produtos e marcas (baixado quando há internet, para quem lança estoque);
 *   - "fila": lançamentos feitos sem internet, enviados quando a conexão volta.
 * Sem biblioteca: só o necessário.
 */
export interface ProdutoLocal {
  id: string;
  codigo: string;
  descricao: string;
  unidade: string;
  porMarca: Record<string, number>;
  busca: string;
}

export interface Catalogo {
  produtos: ProdutoLocal[];
  marcas: Array<{ id: number; nome: string }>;
  baixadoEm: string;
  usuario: string;
}

export interface LancamentoFila {
  chave: string;
  tipo: "ENTRADA" | "SAIDA";
  produtoId: string;
  codigo: string;
  descricao: string;
  unidade: string;
  marcaId: number;
  marca: string;
  quantidade: number;
  motivo: string;
  documento: string;
  ocorridoEm: string;
  usuario: string;
  erro?: string;
}

const NOME = "mt-saneamento";
const VERSAO = 1;

function abrir(): Promise<IDBDatabase> {
  return new Promise((ok, falha) => {
    const r = indexedDB.open(NOME, VERSAO);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains("catalogo")) db.createObjectStore("catalogo");
      if (!db.objectStoreNames.contains("fila")) db.createObjectStore("fila", { keyPath: "chave" });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => falha(r.error);
  });
}

async function operar<T>(loja: string, modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await abrir();
  try {
    return await new Promise<T>((ok, falha) => {
      const tx = db.transaction(loja, modo);
      const req = f(tx.objectStore(loja));
      tx.oncomplete = () => ok(req.result);
      tx.onerror = () => falha(tx.error);
      tx.onabort = () => falha(tx.error);
    });
  } finally {
    db.close();
  }
}

export const salvarCatalogo = (c: Catalogo) => operar("catalogo", "readwrite", (s) => s.put(c, "atual"));
export const lerCatalogo = () => operar<Catalogo | undefined>("catalogo", "readonly", (s) => s.get("atual"));
export const apagarCatalogo = () => operar("catalogo", "readwrite", (s) => s.delete("atual"));

export const colocarNaFila = (l: LancamentoFila) => operar("fila", "readwrite", (s) => s.put(l));
export const lerFila = () => operar<LancamentoFila[]>("fila", "readonly", (s) => s.getAll());
export const tirarDaFila = (chave: string) => operar("fila", "readwrite", (s) => s.delete(chave));

/** Avisa as outras partes da tela (contador da fila) que algo mudou. */
export function avisarMudanca() {
  window.dispatchEvent(new Event("mt-fila"));
}

export function normalizarBusca(t: string): string {
  return t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/** Envia a fila (na ordem em que foi lançada). Para no primeiro erro de rede; erro de regra fica marcado no item. */
export async function enviarFila(): Promise<{ enviados: number; pendentes: number; erros: number }> {
  const fila = (await lerFila()).sort((a, b) => a.ocorridoEm.localeCompare(b.ocorridoEm));
  let enviados = 0;
  for (const l of fila) {
    let r: Response;
    try {
      r = await fetch("/api/offline/fila", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chave: l.chave,
          tipo: l.tipo,
          motivo: l.motivo,
          documento: l.documento,
          ocorridoEm: l.ocorridoEm,
          itens: [{ produto_id: l.produtoId, marca_id: l.marcaId, quantidade: l.quantidade }],
        }),
        redirect: "manual",
      });
    } catch {
      break; // sem internet: tenta depois
    }
    if (r.ok) {
      await tirarDaFila(l.chave);
      enviados++;
    } else if (r.status === 422) {
      const { erro } = (await r.json().catch(() => ({ erro: "Não aceito." }))) as { erro?: string };
      await colocarNaFila({ ...l, erro });
    } else {
      break; // sessão expirada (precisa entrar de novo) ou servidor fora: tenta depois
    }
  }
  const resto = await lerFila();
  avisarMudanca();
  return { enviados, pendentes: resto.length, erros: resto.filter((x) => x.erro).length };
}
