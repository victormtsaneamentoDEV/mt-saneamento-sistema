import type { Resultado } from "@mt-saneamento/regras";
import { Cartao, cx } from "@/components/ui";
import { moeda } from "@/lib/formato";

const pct = (f: number) => `${(f * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

/** Quadro "Resultado líquido" (só na tela; nunca vai para o PDF do cliente). */
export function QuadroResultado({
  r,
  difal,
  uf,
  meta,
  encargosNoPreco,
  contribuinte,
}: {
  r: Resultado;
  difal: number;
  uf: string | null;
  meta: number;
  encargosNoPreco: boolean;
  contribuinte: boolean | null;
}) {
  const faltaContribuinte = contribuinte === null && encargosNoPreco;
  const cor = r.situacao === "prejuizo" ? "text-perigo" : r.situacao === "abaixo" ? "text-alerta" : "text-ok";
  return (
    <Cartao className="mb-4 p-4">
      {faltaContribuinte ? (
        <p className="mb-3 rounded-lg bg-alerta-fundo px-3 py-2 text-sm font-medium text-alerta">
          Informe se o cliente é contribuinte de ICMS (em “Cliente, entrega e condições”). Se for, o ICMS sai do preço.
        </p>
      ) : null}
      <details>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
          <span>
            <span className="block text-sm font-semibold">Resultado líquido</span>
            <span className="text-xs text-texto-suave">depois de impostos, frete, despesas e comissão · toque para ver a conta</span>
          </span>
          <span className="text-right">
            <span className={cx("num block text-lg font-bold", cor)}>{moeda(r.lucro)}</span>
            <span className={cx("num text-sm font-semibold", cor)}>{pct(r.percentual)} da nota</span>
          </span>
        </summary>
        <table className="mt-3 w-full text-sm">
          <tbody className="divide-y divide-borda">
            <tr>
              <td className="py-1.5">Nota de venda</td>
              <td className="num py-1.5 text-right font-semibold">{moeda(r.nota)}</td>
            </tr>
            <tr>
              <td className="py-1.5">Custo do material</td>
              <td className="num py-1.5 text-right">− {moeda(r.custo)}</td>
            </tr>
            {r.descontos.map((d) => (
              <tr key={d.rotulo}>
                <td className="py-1.5">
                  {d.rotulo}
                  {d.detalhe ? <span className="block text-xs text-texto-suave">{d.detalhe}</span> : null}
                </td>
                <td className="num py-1.5 text-right">{d.valor ? `− ${moeda(d.valor)}` : "—"}</td>
              </tr>
            ))}
            <tr>
              <td className="py-1.5 font-semibold">Lucro líquido</td>
              <td className={cx("num py-1.5 text-right font-bold", cor)}>{moeda(r.lucro)}</td>
            </tr>
          </tbody>
        </table>
        <p className="mt-2 text-xs text-texto-suave">
          {difal > 0
            ? `DIFAL de ${pct(difal)}${uf ? ` (${uf})` : ""} somado nos preços.`
            : contribuinte
              ? "Cliente contribuinte de ICMS: sem ICMS no preço."
              : "Cliente não contribuinte (ou não informado): ICMS no preço."}{" "}
          {encargosNoPreco
            ? "Impostos, frete, despesas e o lucro já estão somados nos preços."
            : "Impostos, frete e despesas NÃO estão somados nos preços (ligue no cabeçalho para somar)."}{" "}
          Lucro alvo: {pct(meta)} da nota.
        </p>
      </details>
    </Cartao>
  );
}
