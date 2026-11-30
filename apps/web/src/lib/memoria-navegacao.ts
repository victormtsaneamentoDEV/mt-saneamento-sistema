/**
 * Memória da navegação (Victor, 30/11/2026: "quando clicar na setinha para voltar, voltar para onde estava, sem
 * marcar tudo de novo"). Guarda no sessionStorage da aba o último endereço de cada tela (com filtros, busca, aba e
 * página) e a rolagem de cada endereço. A setinha de voltar usa isso. Avisos de uma vez (?ok=, ?novo=…) não voltam.
 */
const PARAMS_DE_UMA_VEZ = ["ok", "novo", "apagado", "erro"];
const ULTIMA = "nav:ultima:";
const ROLAGEM = "nav:rolagem:";
export const RESTAURAR = "nav:restaurar";

function ler(chave: string): string | null {
  try {
    return sessionStorage.getItem(chave);
  } catch {
    return null;
  }
}

function gravar(chave: string, valor: string) {
  try {
    sessionStorage.setItem(chave, valor);
  } catch {
    /* navegador sem armazenamento: a setinha só não lembra */
  }
}

export function apagar(chave: string) {
  try {
    sessionStorage.removeItem(chave);
  } catch {
    /* idem */
  }
}

/** "/estoque?cat=1&ok=Salvo" → "/estoque?cat=1" */
export function enderecoLimpo(caminho: string, busca: string): string {
  const q = new URLSearchParams(busca);
  for (const p of PARAMS_DE_UMA_VEZ) q.delete(p);
  const s = q.toString();
  return s ? `${caminho}?${s}` : caminho;
}

export function lembrarTela(caminho: string, endereco: string) {
  gravar(ULTIMA + caminho, endereco);
}

/** Para onde a setinha deve ir: a última vez que a pessoa esteve nessa tela, ou o endereço padrão. */
export function enderecoParaVoltar(padrao: string): string {
  const caminho = padrao.split("?")[0]!;
  return ler(ULTIMA + caminho) ?? padrao;
}

export function lembrarRolagem(endereco: string, y: number) {
  gravar(ROLAGEM + endereco, String(Math.round(y)));
}

export function rolagemDe(endereco: string): number | null {
  const v = Number(ler(ROLAGEM + endereco));
  return Number.isFinite(v) && v > 0 ? v : null;
}

export function marcarParaRestaurar(endereco: string) {
  gravar(RESTAURAR, endereco);
}

export function lerRestaurar(): string | null {
  return ler(RESTAURAR);
}
