import { cx } from "./ui";

const ESTILO: Record<string, string> = {
  OK: "bg-ok-fundo text-ok",
  REPOR: "bg-alerta-fundo text-alerta",
  ZERADO: "bg-neutro-fundo text-neutro",
  NEGATIVO: "bg-perigo-fundo text-perigo",
};

const NOME: Record<string, string> = { OK: "OK", REPOR: "Repor", ZERADO: "Zerado", NEGATIVO: "Negativo" };

export function SeloStatus({ status, className }: { status: string | null; className?: string }) {
  const s = status ?? "ZERADO";
  return (
    <span className={cx("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold", ESTILO[s], className)}>
      {NOME[s] ?? s}
    </span>
  );
}
