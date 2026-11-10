import { formatarMoeda } from "@mt-saneamento/regras";

const QTD = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });
const DATA_HORA = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Cuiaba",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export const qtd = (v: number | null | undefined) => QTD.format(Number(v ?? 0));
export const moeda = (v: number | null | undefined) => (v === null || v === undefined ? "—" : formatarMoeda(Number(v)));
export const dataHora = (iso: string) => DATA_HORA.format(new Date(iso));

/** "18653" → "18.653"; mantém o texto se não for número. */
export function inteiro(v: unknown): string {
  const n = Number(v);
  return Number.isFinite(n) ? QTD.format(n) : String(v ?? "");
}
