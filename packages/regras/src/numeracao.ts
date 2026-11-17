/**
 * Número da proposta: é um inteiro exibido com ponto de milhar (2206 → "2.206").
 */
const FORMATO = new Intl.NumberFormat("pt-BR", { useGrouping: true, maximumFractionDigits: 0 });

export function formatarNumeroProposta(numero: number): string {
  if (!Number.isInteger(numero) || numero <= 0) throw new Error("Número de proposta inválido.");
  return FORMATO.format(numero);
}

/**
 * Número que aparece na proposta e na tela: o "Nº da proposta" escrito pelo vendedor, se houver; senão o número do
 * sistema. A revisão (versão) não entra (Victor, 17/11/2026).
 */
export function numeroExibido(numero: number, numeroProposta?: string | null): string {
  const escrito = numeroProposta?.trim();
  return escrito ? escrito : formatarNumeroProposta(numero);
}

/** Aceita "2.206", "2206" ou " 2.206 " e devolve 2206. */
export function lerNumeroProposta(texto: string | number): number {
  const s = String(texto).trim().replace(/\./g, "");
  if (!/^\d+$/.test(s)) throw new Error(`Número de proposta inválido: "${texto}"`);
  const n = Number(s);
  if (n <= 0) throw new Error(`Número de proposta inválido: "${texto}"`);
  return n;
}

/** Próximo número = maior existente + 1 (ou 1 se não houver nenhum). */
export function proximoNumeroProposta(existentes: Iterable<number>): number {
  let maior = 0;
  for (const n of existentes) if (n > maior) maior = n;
  return maior + 1;
}

export interface PropostaNumerada {
  vendedorId: string;
  numero: number;
}

/**
 * Numeração POR VENDEDOR (decisão de 10/11/2026): cada vendedor tem sua própria sequência.
 * O contador de cada vendedor começa em 0 (a primeira proposta é a nº 1) e o Admin
 * pode ajustar o ponto de partida de cada um depois (ex.: Marco continuar do 2.2xx).
 */
export function proximoNumeroDoVendedor(
  propostas: Iterable<PropostaNumerada>,
  vendedorId: string,
  contadorInicial = 0,
): number {
  let maior = contadorInicial;
  for (const p of propostas) if (p.vendedorId === vendedorId && p.numero > maior) maior = p.numero;
  return maior + 1;
}
