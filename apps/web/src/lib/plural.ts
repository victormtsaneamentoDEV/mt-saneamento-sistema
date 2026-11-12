/** "1 item" / "3 itens": número + palavra no singular ou plural (no lugar de "item(ns)"). */
export function plural(n: number, singular: string, pluralForma: string): string {
  return `${n.toLocaleString("pt-BR")} ${n === 1 ? singular : pluralForma}`;
}
